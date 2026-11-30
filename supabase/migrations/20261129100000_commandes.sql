-- Phase 6 : vitrine, créneaux, passage de commande (paiement au retrait), mise en ligne.

-- ---------------------------------------------------------------------------
-- Outils
-- ---------------------------------------------------------------------------

create function private.lire_uuid(p_texte text)
returns uuid
language sql
immutable
set search_path = pg_catalog
as $$
  select case
    when p_texte ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then p_texte::uuid
  end;
$$;

-- ---------------------------------------------------------------------------
-- Grille des créneaux
-- ---------------------------------------------------------------------------

-- Créneaux théoriques d'un jour local. Une fermeture exceptionnelle supprime la
-- journée ; des horaires exceptionnels remplacent ceux de la semaine.
create function private.grille_creneaux(p_store uuid, p_date date)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with magasin as (
    select make_interval(mins => s.slot_duration_min) as duree, b.timezone
    from public.stores s
    join public.businesses b on b.id = s.business_id
    where s.id = p_store
  ),
  fermeture as (
    select exists (
      select 1 from public.pickup_exceptions e
      where e.store_id = p_store and e.date = p_date and e.kind = 'closed'
    ) as ferme,
    exists (
      select 1 from public.pickup_exceptions e
      where e.store_id = p_store and e.date = p_date and e.kind = 'custom_hours'
    ) as exceptionnel
  ),
  plages as (
    select e.opens_at, e.closes_at
    from public.pickup_exceptions e, fermeture f
    where e.store_id = p_store and e.date = p_date and e.kind = 'custom_hours' and not f.ferme
    union all
    select h.opens_at, h.closes_at
    from public.store_hours h, fermeture f
    where h.store_id = p_store
      and h.kind = 'pickup'
      and h.weekday = extract(isodow from p_date)
      and not f.ferme
      and not f.exceptionnel
  )
  select distinct
    (t.debut at time zone m.timezone) as starts_at,
    ((t.debut + m.duree) at time zone m.timezone) as ends_at
  from magasin m
  cross join plages p
  cross join lateral generate_series(p_date + p.opens_at, p_date + p.closes_at - m.duree, m.duree) as t (debut)
  order by 1;
$$;

-- Créneaux réservables d'un établissement actif d'une boutique publiée.
-- restant est nul quand la capacité est illimitée.
create function public.creneaux_disponibles(p_store uuid)
returns table (starts_at timestamptz, ends_at timestamptz, restant integer)
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
#variable_conflict use_column
declare
  v_store public.stores%rowtype;
  v_tz text;
  v_jour date;
begin
  select s.* into v_store from public.stores s where s.id = p_store and s.is_active;
  if not found then
    return;
  end if;

  if not (private.is_public_business(v_store.business_id) or private.is_member(v_store.business_id)) then
    return;
  end if;

  select b.timezone into v_tz from public.businesses b where b.id = v_store.business_id;
  v_jour := (now() at time zone v_tz)::date;

  return query
    select
      g.starts_at,
      g.ends_at,
      case when v_store.slot_capacity is null then null
        else (v_store.slot_capacity - coalesce(ps.booked, 0))::integer
      end
    from generate_series(v_jour, v_jour + v_store.max_days_ahead - 1, interval '1 day') as d (jour)
    cross join lateral private.grille_creneaux(p_store, d.jour::date) g
    left join public.pickup_slots ps on ps.store_id = p_store and ps.starts_at = g.starts_at
    where g.starts_at >= now() + make_interval(mins => v_store.lead_time_min)
      and (v_store.slot_capacity is null or coalesce(ps.booked, 0) < v_store.slot_capacity)
    order by g.starts_at;
end;
$$;

-- ---------------------------------------------------------------------------
-- Passage de commande
-- ---------------------------------------------------------------------------

-- Charge utile :
-- { business_id, store_id, cle, creneau, conditions_acceptees,
--   client: { prenom, nom, email, telephone, commentaire },
--   lignes: [ { produit, quantite, options: [ { option, valeurs: [uuid], texte } ] } ] }
-- Les prix du navigateur ne sont jamais lus.
create function private.place_order(p_commande jsonb)
returns table (order_id uuid, order_number text, public_token uuid, deja_existante boolean)
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
#variable_conflict use_column
declare
  v_business_id uuid := private.lire_uuid(p_commande ->> 'business_id');
  v_store_id uuid := private.lire_uuid(p_commande ->> 'store_id');
  v_cle uuid := private.lire_uuid(p_commande ->> 'cle');
  v_business public.businesses%rowtype;
  v_store public.stores%rowtype;
  v_existante public.orders%rowtype;
  v_droits record;
  v_creneau timestamptz;
  v_fin timestamptz;
  v_jour date;
  v_aujourdhui date;
  v_slot uuid;
  v_lignes jsonb := p_commande -> 'lignes';
  v_ligne jsonb;
  v_produit record;
  v_option record;
  v_choix jsonb;
  v_choix_tous jsonb;
  v_valeurs uuid[];
  v_nb_brut integer;
  v_min integer;
  v_max integer;
  v_texte text;
  v_prix integer;
  v_snapshot jsonb;
  v_quantite integer;
  v_items jsonb := '[]'::jsonb;
  v_sous_total bigint := 0;
  v_prenom text := btrim(coalesce(p_commande #>> '{client,prenom}', ''));
  v_nom text := btrim(coalesce(p_commande #>> '{client,nom}', ''));
  v_email text := lower(btrim(coalesce(p_commande #>> '{client,email}', '')));
  v_telephone text := btrim(coalesce(p_commande #>> '{client,telephone}', ''));
  v_commentaire text := nullif(btrim(coalesce(p_commande #>> '{client,commentaire}', '')), '');
  v_compteur integer;
  v_numero text;
  v_statut public.order_status;
  v_order uuid;
  v_token uuid;
  v_nb integer;
  v_ok integer;
  v_q record;
begin
  if v_business_id is null or v_store_id is null or v_cle is null then
    raise exception 'panier_invalide' using errcode = 'P0001';
  end if;

  -- Un double envoi de la même clé attend la première transaction puis renvoie sa commande.
  perform pg_advisory_xact_lock(hashtextextended('commande:' || v_business_id || ':' || v_cle, 0));

  select o.* into v_existante
  from public.orders o
  where o.business_id = v_business_id and o.idempotency_key = v_cle;

  if found then
    return query select v_existante.id, v_existante.order_number, v_existante.public_token, true;
    return;
  end if;

  select b.* into v_business
  from public.businesses b
  where b.id = v_business_id and b.status = 'published' and b.deleted_at is null;

  if not found then
    raise exception 'boutique_fermee' using errcode = 'P0001';
  end if;

  select s.* into v_store
  from public.stores s
  where s.id = v_store_id and s.business_id = v_business_id and s.is_active;

  if not found then
    raise exception 'boutique_fermee' using errcode = 'P0001';
  end if;

  select * into v_droits from private.business_entitlements(v_business_id);

  if not v_business.pickup_payment_enabled or not coalesce(v_droits.pickup_payments, false) then
    raise exception 'paiement_indisponible' using errcode = 'P0001';
  end if;

  if v_droits.monthly_order_limit is not null then
    perform pg_advisory_xact_lock(hashtextextended('quota:' || v_business_id, 0));

    select count(*) into v_nb
    from public.orders o
    where o.business_id = v_business_id
      and o.status <> 'cancelled'
      and o.created_at >= date_trunc('month', now() at time zone v_business.timezone) at time zone v_business.timezone;

    if v_nb >= v_droits.monthly_order_limit then
      raise exception 'limite_commandes' using errcode = 'P0001';
    end if;
  end if;

  -- Coordonnées : la Server Action normalise déjà, la base vérifie à nouveau.
  if char_length(v_prenom) not between 1 and 60
     or char_length(v_nom) not between 1 and 60
     or char_length(v_email) > 254
     or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
     or v_telephone !~ '^\+[1-9][0-9]{7,14}$'
     or char_length(coalesce(v_commentaire, '')) > 500 then
    raise exception 'client_invalide' using errcode = 'P0001';
  end if;

  if (p_commande -> 'conditions_acceptees') is distinct from 'true'::jsonb then
    raise exception 'conditions_requises' using errcode = 'P0001';
  end if;

  -- Créneau : il doit appartenir à la grille recalculée.
  begin
    v_creneau := (p_commande ->> 'creneau')::timestamptz;
  exception when others then
    raise exception 'creneau_invalide' using errcode = 'P0001';
  end;

  if v_creneau is null then
    raise exception 'creneau_invalide' using errcode = 'P0001';
  end if;

  v_jour := (v_creneau at time zone v_business.timezone)::date;
  v_aujourdhui := (now() at time zone v_business.timezone)::date;

  if v_creneau < now() + make_interval(mins => v_store.lead_time_min)
     or v_jour > v_aujourdhui + v_store.max_days_ahead - 1 then
    raise exception 'creneau_invalide' using errcode = 'P0001';
  end if;

  select g.ends_at into v_fin
  from private.grille_creneaux(v_store.id, v_jour) g
  where g.starts_at = v_creneau;

  if not found then
    raise exception 'creneau_invalide' using errcode = 'P0001';
  end if;

  -- Lignes : prix et options recalculés depuis la base.
  if jsonb_typeof(v_lignes) is distinct from 'array' or jsonb_array_length(v_lignes) not between 1 and 30 then
    raise exception 'panier_invalide' using errcode = 'P0001';
  end if;

  for v_ligne in select value from jsonb_array_elements(v_lignes) loop
    if jsonb_typeof(v_ligne) is distinct from 'object'
       or coalesce(v_ligne ->> 'quantite', '') !~ '^[0-9]{1,2}$' then
      raise exception 'panier_invalide' using errcode = 'P0001';
    end if;

    v_quantite := (v_ligne ->> 'quantite')::integer;
    if v_quantite not between 1 and 99 then
      raise exception 'panier_invalide' using errcode = 'P0001';
    end if;

    select p.id, p.name, p.base_price_cents, p.max_per_order, a.price_override_cents, a.daily_quota
    into v_produit
    from public.products p
    join public.product_categories c on c.id = p.category_id and c.business_id = p.business_id
    left join public.product_store_availability a on a.product_id = p.id and a.store_id = v_store.id
    where p.id = private.lire_uuid(v_ligne ->> 'produit')
      and p.business_id = v_business_id
      and p.status = 'active'
      and c.is_visible
      and coalesce(a.is_available, true);

    if not found then
      raise exception 'produit_indisponible' using errcode = 'P0001', detail = coalesce(v_ligne ->> 'produit', '');
    end if;

    v_prix := coalesce(v_produit.price_override_cents, v_produit.base_price_cents);
    v_snapshot := '[]'::jsonb;
    v_choix_tous := coalesce(v_ligne -> 'options', '[]'::jsonb);

    if jsonb_typeof(v_choix_tous) <> 'array' or jsonb_array_length(v_choix_tous) > 20 then
      raise exception 'option_invalide' using errcode = 'P0001';
    end if;

    -- Chaque choix vise une option distincte de ce produit.
    select count(*), count(distinct o.id) filter (where o.id is not null), count(o.id)
    into v_nb, v_ok, v_nb_brut
    from jsonb_array_elements(v_choix_tous) e
    left join public.product_options o
      on o.id = private.lire_uuid(e ->> 'option') and o.product_id = v_produit.id;

    if v_nb_brut <> v_nb or v_ok <> v_nb then
      raise exception 'option_invalide' using errcode = 'P0001';
    end if;

    for v_option in
      select o.* from public.product_options o
      where o.product_id = v_produit.id
      order by o.position, o.id
    loop
      select e.value into v_choix
      from jsonb_array_elements(v_choix_tous) as e (value)
      where private.lire_uuid(e.value ->> 'option') = v_option.id;

      if v_option.option_type = 'text' then
        v_texte := nullif(btrim(coalesce(v_choix ->> 'texte', '')), '');

        if v_texte is null and v_option.is_required then
          raise exception 'option_requise' using errcode = 'P0001';
        end if;
        if char_length(coalesce(v_texte, '')) > coalesce(v_option.max_length, 200) then
          raise exception 'option_invalide' using errcode = 'P0001';
        end if;

        if v_texte is not null then
          v_snapshot := v_snapshot || jsonb_build_object('option', v_option.name, 'type', 'text', 'texte', v_texte);
        end if;
      else
        if v_choix is not null and jsonb_typeof(v_choix -> 'valeurs') is distinct from 'array' then
          raise exception 'option_invalide' using errcode = 'P0001';
        end if;

        select count(*), array_agg(distinct private.lire_uuid(x)) filter (where private.lire_uuid(x) is not null)
        into v_nb_brut, v_valeurs
        from jsonb_array_elements_text(coalesce(v_choix -> 'valeurs', '[]'::jsonb)) x;

        v_valeurs := coalesce(v_valeurs, '{}');
        if cardinality(v_valeurs) <> v_nb_brut then
          raise exception 'option_invalide' using errcode = 'P0001';
        end if;

        v_min := case when v_option.is_required then 1 else 0 end;
        if v_option.option_type = 'single' then
          v_max := 1;
        else
          v_min := greatest(v_min, coalesce(v_option.min_select, 0));
          v_max := coalesce(v_option.max_select, 100);
        end if;

        if cardinality(v_valeurs) < v_min then
          raise exception 'option_requise' using errcode = 'P0001';
        end if;
        if cardinality(v_valeurs) > v_max then
          raise exception 'option_invalide' using errcode = 'P0001';
        end if;

        if cardinality(v_valeurs) > 0 then
          select count(*), coalesce(sum(v.price_delta_cents), 0),
            jsonb_agg(jsonb_build_object('libelle', v.label, 'supplement', v.price_delta_cents) order by v.position, v.id)
          into v_nb, v_ok, v_choix
          from public.product_option_values v
          where v.option_id = v_option.id and v.id = any (v_valeurs) and v.is_available;

          if v_nb <> cardinality(v_valeurs) then
            raise exception 'option_invalide' using errcode = 'P0001';
          end if;

          v_prix := v_prix + v_ok;
          v_snapshot := v_snapshot || jsonb_build_object(
            'option', v_option.name, 'type', v_option.option_type, 'valeurs', v_choix
          );
        end if;
      end if;
    end loop;

    v_prix := greatest(v_prix, 0);
    v_sous_total := v_sous_total + v_prix::bigint * v_quantite;
    v_items := v_items || jsonb_build_object(
      'produit', v_produit.id,
      'nom', v_produit.name,
      'prix', v_prix,
      'quantite', v_quantite,
      'options', v_snapshot,
      'max', v_produit.max_per_order,
      'quota', v_produit.daily_quota
    );
  end loop;

  if v_sous_total > 2000000 then
    raise exception 'panier_invalide' using errcode = 'P0001';
  end if;

  for v_q in
    select (i ->> 'produit')::uuid as produit, min(i ->> 'nom') as nom,
      sum((i ->> 'quantite')::integer) as quantite,
      min((i ->> 'max')::integer) as maximum
    from jsonb_array_elements(v_items) i
    group by 1
  loop
    if v_q.maximum is not null and v_q.quantite > v_q.maximum then
      raise exception 'quantite_max' using errcode = 'P0001', detail = v_q.nom;
    end if;
  end loop;

  -- Réservation atomique du créneau (ARCHITECTURE §6.2).
  insert into public.pickup_slots as ps (business_id, store_id, starts_at, ends_at, capacity, booked)
  values (v_business_id, v_store.id, v_creneau, v_fin, coalesce(v_store.slot_capacity, 32767), 1)
  on conflict (store_id, starts_at) do update
    set booked = ps.booked + 1, capacity = excluded.capacity
    where ps.booked < excluded.capacity
  returning ps.id into v_slot;

  if v_slot is null then
    raise exception 'creneau_complet' using errcode = 'P0001';
  end if;

  -- Quotas journaliers, dans l'ordre des produits pour éviter les verrous croisés.
  for v_q in
    select (i ->> 'produit')::uuid as produit, min(i ->> 'nom') as nom,
      sum((i ->> 'quantite')::integer) as quantite,
      min((i ->> 'quota')::integer) as quota
    from jsonb_array_elements(v_items) i
    group by 1
    order by 1
  loop
    if v_q.quota is not null and v_q.quantite > v_q.quota then
      raise exception 'quota_produit' using errcode = 'P0001', detail = v_q.nom;
    end if;

    v_ok := null;
    insert into public.product_daily_usage as u (product_id, store_id, business_id, pickup_date, reserved)
    values (v_q.produit, v_store.id, v_business_id, v_jour, v_q.quantite)
    on conflict (product_id, store_id, pickup_date) do update
      set reserved = u.reserved + excluded.reserved
      where v_q.quota is null or u.reserved + excluded.reserved <= v_q.quota
    returning 1 into v_ok;

    if v_ok is null then
      raise exception 'quota_produit' using errcode = 'P0001', detail = v_q.nom;
    end if;
  end loop;

  insert into private.order_counters as c (business_id, last_value)
  values (v_business_id, 1)
  on conflict (business_id) do update set last_value = c.last_value + 1
  returning c.last_value into v_compteur;

  v_numero := coalesce(nullif(upper(left(regexp_replace(v_business.slug::text, '[^a-z]', '', 'g'), 3)), ''), 'CMD')
    || '-' || lpad(v_compteur::text, 4, '0');

  v_statut := case when v_business.auto_confirm_orders then 'confirmed' else 'new' end;

  insert into public.orders as o (
    business_id, store_id, order_number, idempotency_key, status, payment_mode, payment_status,
    customer_first_name, customer_last_name, customer_email, customer_phone, customer_comment,
    pickup_slot_id, pickup_starts_at, pickup_ends_at,
    subtotal_cents, deposit_cents, total_cents, terms_version, terms_accepted_at
  ) values (
    v_business_id, v_store.id, v_numero, v_cle, v_statut, 'at_pickup', 'unpaid',
    v_prenom, v_nom, v_email, v_telephone, v_commentaire,
    v_slot, v_creneau, v_fin,
    v_sous_total, 0, v_sous_total,
    'retrait-v1:' || coalesce(left(md5(v_business.order_terms), 12), 'standard'), now()
  )
  returning o.id, o.public_token into v_order, v_token;

  insert into public.order_items (order_id, business_id, product_id, product_name, unit_price_cents, quantity, options, line_total_cents)
  select v_order, v_business_id, (i ->> 'produit')::uuid, i ->> 'nom', (i ->> 'prix')::integer,
    (i ->> 'quantite')::smallint, i -> 'options', (i ->> 'prix')::integer * (i ->> 'quantite')::integer
  from jsonb_array_elements(v_items) with ordinality as l (i, rang)
  order by l.rang;

  insert into public.order_status_history (order_id, business_id, from_status, to_status, actor_type, note)
  values (v_order, v_business_id, null, 'new', 'customer', 'Commande passée sur la boutique');

  if v_statut = 'confirmed' then
    insert into public.order_status_history (order_id, business_id, from_status, to_status, actor_type, note)
    values (v_order, v_business_id, 'new', 'confirmed', 'system', 'Acceptation automatique');
  end if;

  -- File d'envoi : les messages partent à la phase 7.
  insert into public.notifications (business_id, order_id, recipient_type, channel, to_address, template, payload, dedupe_key)
  values (
    v_business_id, v_order, 'customer', 'email', v_email, 'commande_recue',
    jsonb_build_object('order_number', v_numero, 'public_token', v_token),
    'commande:' || v_order || ':client'
  );

  if v_business.contact_email is not null then
    insert into public.notifications (business_id, order_id, recipient_type, channel, to_address, template, payload, dedupe_key)
    values (
      v_business_id, v_order, 'merchant', 'email', v_business.contact_email, 'nouvelle_commande',
      jsonb_build_object('order_number', v_numero),
      'commande:' || v_order || ':commercant'
    );
  end if;

  return query select v_order, v_numero, v_token, false;
end;
$$;

create function public.place_order(p_commande jsonb)
returns table (order_id uuid, order_number text, public_token uuid, deja_existante boolean)
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if coalesce(auth.role(), '') not in ('service_role', '') then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;

  return query select * from private.place_order(p_commande);
end;
$$;

-- ---------------------------------------------------------------------------
-- Libération à l'annulation
-- ---------------------------------------------------------------------------

create function private.release_order_reservations(p_order uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_order public.orders%rowtype;
  v_tz text;
begin
  select o.* into v_order from public.orders o where o.id = p_order;
  if not found or v_order.pickup_starts_at is null then
    return;
  end if;

  select b.timezone into v_tz from public.businesses b where b.id = v_order.business_id;

  if v_order.pickup_slot_id is not null then
    update public.pickup_slots
    set booked = greatest(booked - 1, 0)
    where id = v_order.pickup_slot_id;
  end if;

  update public.product_daily_usage u
  set reserved = greatest(u.reserved - q.quantite, 0)
  from (
    select i.product_id, sum(i.quantity)::integer as quantite
    from public.order_items i
    where i.order_id = p_order and i.product_id is not null
    group by i.product_id
  ) q
  where u.product_id = q.product_id
    and u.store_id = v_order.store_id
    and u.pickup_date = (v_order.pickup_starts_at at time zone v_tz)::date;
end;
$$;

-- Même matrice qu'en phase 2 ; une annulation libère désormais le créneau et les quotas.
create or replace function private.transition_order_status(
  target_order uuid,
  to_status public.order_status,
  note text,
  actor public.actor_type
)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_order public.orders%rowtype;
  v_role text := coalesce(auth.role(), '');
  v_actor public.actor_type;
  v_allowed boolean := false;
begin
  select * into v_order from public.orders where id = target_order for update;
  if not found then
    raise exception 'commande_introuvable' using errcode = 'P0001';
  end if;

  if v_role = 'authenticated' then
    if not private.has_role(v_order.business_id, array['owner', 'manager', 'staff']::public.member_role[]) then
      raise exception 'acces_refuse' using errcode = 'P0001';
    end if;
    v_actor := 'merchant';
  elsif v_role in ('service_role', '') then
    v_actor := actor;
  else
    raise exception 'acces_refuse' using errcode = 'P0001';
  end if;

  v_allowed := (
    v_actor = 'merchant' and (
      (v_order.status = 'new' and to_status in ('confirmed', 'cancelled'))
      or (v_order.status = 'confirmed' and to_status in ('preparing', 'cancelled'))
      or (v_order.status = 'preparing' and to_status in ('ready', 'cancelled'))
      or (v_order.status = 'ready' and to_status in ('picked_up', 'cancelled'))
    )
  ) or (
    v_actor in ('system', 'stripe') and v_order.status = 'pending_payment' and to_status in ('new', 'cancelled')
  ) or (
    v_actor in ('stripe', 'admin')
    and v_order.status in ('picked_up', 'cancelled')
    and to_status = 'refunded'
    and v_order.payment_status in ('paid', 'partially_refunded', 'refunded')
  );

  if not v_allowed then
    raise exception 'transition_interdite' using errcode = 'P0001';
  end if;

  update public.orders
  set status = to_status
  where id = target_order;

  if to_status = 'cancelled' then
    perform private.release_order_reservations(target_order);
  end if;

  insert into public.order_status_history (
    order_id, business_id, from_status, to_status, actor_type, actor_user_id, note
  ) values (
    target_order, v_order.business_id, v_order.status, to_status, v_actor, auth.uid(), note
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Suivi public d'une commande
-- ---------------------------------------------------------------------------

-- Le jeton (uuid aléatoire) suffit pour lire le récapitulatif. Ni courriel,
-- ni téléphone, ni nom de famille ne sont renvoyés.
create function public.commande_publique(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select jsonb_build_object(
    'numero', o.order_number,
    'statut', o.status,
    'mode_paiement', o.payment_mode,
    'prenom', o.customer_first_name,
    'retrait_debut', o.pickup_starts_at,
    'retrait_fin', o.pickup_ends_at,
    'total_centimes', o.total_cents,
    'creee_le', o.created_at,
    'boutique', jsonb_build_object(
      'nom', b.name,
      'slug', b.slug,
      'telephone', b.phone,
      'fuseau', b.timezone
    ),
    'etablissement', jsonb_build_object(
      'nom', s.name,
      'adresse', s.address_line,
      'code_postal', s.postal_code,
      'ville', s.city
    ),
    'lignes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'nom', i.product_name,
        'quantite', i.quantity,
        'prix_unitaire', i.unit_price_cents,
        'total', i.line_total_cents,
        'options', i.options
      ) order by i.created_at, i.id)
      from public.order_items i
      where i.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  join public.businesses b on b.id = o.business_id
  join public.stores s on s.id = o.store_id
  where o.public_token = p_token
    and o.anonymized_at is null;
$$;

-- ---------------------------------------------------------------------------
-- Onboarding : horaires (étape 4) et mise en ligne (étape 5)
-- ---------------------------------------------------------------------------

create function private.boutique_a_des_horaires(p_business uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select exists (
    select 1
    from public.store_hours h
    join public.stores s on s.id = h.store_id
    where h.business_id = p_business and h.kind = 'pickup' and s.is_active
  );
$$;

create function public.terminer_etape_horaires(p_business uuid)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if p_business is null or not private.has_role(p_business, array['owner']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;

  if not private.boutique_a_des_horaires(p_business) then
    raise exception 'horaires_requis' using errcode = 'P0001';
  end if;

  update public.businesses
  set onboarding_step = 5
  where id = p_business and onboarding_step = 4;
end;
$$;

create function public.publier_boutique(p_business uuid)
returns text
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_business public.businesses%rowtype;
begin
  if p_business is null or not private.has_role(p_business, array['owner']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;

  select * into v_business from public.businesses where id = p_business for update;

  if v_business.status = 'published' then
    return v_business.slug::text;
  end if;

  if v_business.status <> 'onboarding' or v_business.deleted_at is not null then
    raise exception 'boutique_bloquee' using errcode = 'P0001';
  end if;

  if v_business.onboarding_step < 5 then
    raise exception 'etapes_incompletes' using errcode = 'P0001';
  end if;

  if not private.boutique_a_des_horaires(p_business) then
    raise exception 'horaires_requis' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
    from public.products p
    join public.product_categories c on c.id = p.category_id
    where p.business_id = p_business and p.status = 'active' and c.is_visible
  ) then
    raise exception 'produit_requis' using errcode = 'P0001';
  end if;

  update public.businesses
  set status = 'published', published_at = coalesce(published_at, now())
  where id = p_business;

  return v_business.slug::text;
end;
$$;

-- ---------------------------------------------------------------------------
-- Droits
-- ---------------------------------------------------------------------------

revoke all on function private.lire_uuid(text) from public, anon, authenticated;
revoke all on function private.grille_creneaux(uuid, date) from public, anon, authenticated;
revoke all on function public.creneaux_disponibles(uuid) from public, anon, authenticated;
revoke all on function private.place_order(jsonb) from public, anon, authenticated;
revoke all on function public.place_order(jsonb) from public, anon, authenticated;
revoke all on function private.release_order_reservations(uuid) from public, anon, authenticated;
revoke all on function public.commande_publique(uuid) from public, anon, authenticated;
revoke all on function private.boutique_a_des_horaires(uuid) from public, anon, authenticated;
revoke all on function public.terminer_etape_horaires(uuid) from public, anon, authenticated;
revoke all on function public.publier_boutique(uuid) from public, anon, authenticated;

grant execute on function private.lire_uuid(text) to service_role;
grant execute on function private.grille_creneaux(uuid, date) to service_role;
grant execute on function public.creneaux_disponibles(uuid) to anon, authenticated, service_role;
grant execute on function private.place_order(jsonb) to service_role;
grant execute on function public.place_order(jsonb) to service_role;
grant execute on function private.release_order_reservations(uuid) to service_role;
grant execute on function public.commande_publique(uuid) to anon, authenticated, service_role;
grant execute on function private.boutique_a_des_horaires(uuid) to service_role;
grant execute on function public.terminer_etape_horaires(uuid) to authenticated, service_role;
grant execute on function public.publier_boutique(uuid) to authenticated, service_role;
