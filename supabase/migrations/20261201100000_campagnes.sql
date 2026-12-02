-- Phase 8 : moteur de campagnes unique (docs/PHASE_08_SPEC.md).
-- Les tables preorder_* deviennent campaigns / campaign_items ; place_order applique
-- les offres ; les annulations portent un motif ; une absence se déclare.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.campaign_intent as enum ('unsold', 'first_buyers', 'happy_hour');
create type public.cancel_reason as enum ('merchant', 'no_show', 'customer', 'payment_expired', 'other');

-- ---------------------------------------------------------------------------
-- Tables de campagne (évolution de preorder_*, vides jusqu'ici)
-- ---------------------------------------------------------------------------

drop table public.preorder_campaign_stores;

drop policy campaigns_select_membre on public.preorder_campaigns;
drop policy campaigns_select_public on public.preorder_campaigns;
drop policy campaigns_write on public.preorder_campaigns;
drop policy preorder_items_select_membre on public.preorder_items;
drop policy preorder_items_select_public on public.preorder_items;
drop policy preorder_items_write on public.preorder_items;

alter table public.preorder_campaigns rename to campaigns;
alter table public.preorder_items rename to campaign_items;

alter table public.campaigns rename column order_opens_at to starts_at;
alter table public.campaigns rename column order_closes_at to ends_at;
alter table public.campaigns drop constraint preorder_window;
alter table public.campaigns drop column pickup_starts_on;
alter table public.campaigns drop column pickup_ends_on;
alter table public.campaigns rename constraint preorder_deposit to campaigns_deposit;

alter table public.campaigns
  add column store_id uuid not null,
  add column intent public.campaign_intent not null,
  add column pickup_starts_at timestamptz not null,
  add column pickup_ends_at timestamptz not null,
  add column orders_limit integer,
  add column orders_reserved integer not null default 0,
  add column published_at timestamptz,
  add column closed_at timestamptz,
  add constraint campaigns_store_fk foreign key (store_id, business_id) references public.stores (id, business_id),
  add constraint campaigns_window check (ends_at > starts_at),
  add constraint campaigns_pickup check (pickup_ends_at > pickup_starts_at and pickup_ends_at > starts_at),
  add constraint campaigns_orders_limit check (orders_limit is null or orders_limit between 1 and 10000),
  add constraint campaigns_orders_reserved check (
    orders_reserved >= 0 and (orders_limit is null or orders_reserved <= orders_limit)
  ),
  add constraint campaigns_name check (char_length(name) between 1 and 80),
  add constraint campaigns_slug check (slug ~ '^[a-z0-9](-?[a-z0-9])*$' and char_length(slug) <= 60),
  add constraint campaigns_description check (char_length(description) <= 300);

create index campaigns_business_status_idx on public.campaigns (business_id, status, ends_at);
create index campaigns_store_starts_idx on public.campaigns (store_id, starts_at);

alter table public.campaign_items drop constraint preorder_items_price;
alter table public.campaign_items rename constraint preorder_items_reserved to campaign_items_reserved;
alter table public.campaign_items rename constraint preorder_items_max to campaign_items_max;
alter table public.campaign_items
  add column reference_price_cents integer not null,
  add constraint campaign_items_product_unique unique (campaign_id, product_id),
  add constraint campaign_items_price check (price_cents >= 0 and price_cents < reference_price_cents),
  add constraint campaign_items_limit check (quantity_limit is null or quantity_limit between 1 and 9999);

-- ---------------------------------------------------------------------------
-- Commandes : attribution par ligne, motif d'annulation
-- ---------------------------------------------------------------------------

alter table public.orders rename column preorder_campaign_id to campaign_id;
alter table public.orders rename constraint orders_preorder_fk to orders_campaign_fk;
alter table public.orders
  add column cancel_reason public.cancel_reason,
  add constraint orders_cancel_reason check (cancel_reason is null or status in ('cancelled', 'refunded'));

create index orders_campaign_idx on public.orders (campaign_id) where campaign_id is not null;
create index orders_campaign_phone_idx on public.orders (campaign_id, customer_phone)
  where campaign_id is not null and status <> 'cancelled';

alter table public.order_items rename column preorder_item_id to campaign_item_id;
alter table public.order_items rename constraint order_items_preorder_fk to order_items_campaign_fk;
alter table public.order_items add column regular_unit_price_cents integer;
update public.order_items set regular_unit_price_cents = unit_price_cents;
alter table public.order_items
  alter column regular_unit_price_cents set not null,
  add constraint order_items_regular_price check (regular_unit_price_cents >= unit_price_cents);

-- Une ligne sans offre a pour prix habituel son prix appliqué.
create function private.order_items_prix_habituel()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.regular_unit_price_cents := coalesce(new.regular_unit_price_cents, new.unit_price_cents);
  return new;
end;
$$;

create trigger order_items_prix_habituel
before insert on public.order_items
for each row execute function private.order_items_prix_habituel();

-- ---------------------------------------------------------------------------
-- RLS : lecture seule ; écriture par fonctions uniquement
-- ---------------------------------------------------------------------------

revoke insert, update, delete on public.campaigns from authenticated;
revoke insert, update, delete on public.campaign_items from authenticated;

create policy campaigns_select_membre on public.campaigns
  for select to authenticated
  using (private.is_member(business_id));

create policy campaigns_select_public on public.campaigns
  for select to anon
  using (
    status = 'published'
    and closed_at is null
    and ends_at > now()
    and private.is_public_business(business_id)
  );

create policy campaign_items_select_membre on public.campaign_items
  for select to authenticated
  using (private.is_member(business_id));

create policy campaign_items_select_public on public.campaign_items
  for select to anon
  using (
    exists (
      select 1 from public.campaigns c
      where c.id = campaign_items.campaign_id
        and c.status = 'published'
        and c.closed_at is null
        and c.ends_at > now()
        and private.is_public_business(c.business_id)
    )
  );

-- ---------------------------------------------------------------------------
-- Droit « campagnes » porté par la donnée des offres
-- ---------------------------------------------------------------------------

update public.subscription_plans
set features = features || jsonb_build_object('campaigns', code <> 'starter');

create function private.offre_campagnes(p_plan text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select coalesce((
    select (p.features ->> 'campaigns')::boolean
    from public.subscription_plans p
    where p.code = p_plan and p.is_active
  ), false);
$$;

create function private.droit_campagnes(p_business uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select private.offre_campagnes((select e.plan_code from private.business_entitlements(p_business) e));
$$;

-- ---------------------------------------------------------------------------
-- Passage de commande
-- ---------------------------------------------------------------------------

-- Charge utile : celle de la phase 6, plus un champ facultatif « campagne ».
-- Les prix du navigateur ne sont jamais lus. Ordre des verrous identique pour
-- toutes les commandes : idempotence, quota mensuel, téléphone et campagne,
-- créneau, campagne, articles, quotas journaliers (PHASE_08_SPEC §4.4).
create or replace function private.place_order(p_commande jsonb)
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
  v_campagne_id uuid := private.lire_uuid(p_commande ->> 'campagne');
  v_business public.businesses%rowtype;
  v_store public.stores%rowtype;
  v_campagne public.campaigns%rowtype;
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
  v_article_id uuid;
  v_article_prix integer;
  v_article_max integer;
  v_option record;
  v_choix jsonb;
  v_choix_tous jsonb;
  v_valeurs uuid[];
  v_nb_brut integer;
  v_min integer;
  v_max integer;
  v_texte text;
  v_base integer;
  v_prix integer;
  v_regulier integer;
  v_snapshot jsonb;
  v_quantite integer;
  v_items jsonb := '[]'::jsonb;
  v_sous_total bigint := 0;
  v_offre_utilisee boolean := false;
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

  -- Campagne : publiée, ouverte, même établissement, droit de l'offre.
  if jsonb_typeof(p_commande -> 'campagne') is not null and jsonb_typeof(p_commande -> 'campagne') <> 'null' then
    if v_campagne_id is null then
      raise exception 'offre_inactive' using errcode = 'P0001';
    end if;

    select c.* into v_campagne
    from public.campaigns c
    where c.id = v_campagne_id
      and c.business_id = v_business_id
      and c.store_id = v_store.id
      and c.status = 'published'
      and c.closed_at is null
      and c.starts_at <= now()
      and c.ends_at > now();

    if not found then
      raise exception 'offre_inactive' using errcode = 'P0001';
    end if;

    if not private.offre_campagnes(v_droits.plan_code) then
      raise exception 'offre_indisponible' using errcode = 'P0001';
    end if;

    if v_campagne.deposit_type <> 'none' then
      raise exception 'paiement_indisponible' using errcode = 'P0001';
    end if;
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

    v_base := coalesce(v_produit.price_override_cents, v_produit.base_price_cents);
    v_prix := v_base;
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

    v_regulier := greatest(v_prix, 0);

    -- Prix de l'offre : base remplacée, suppléments d'options au prix normal,
    -- jamais au-dessus du prix habituel.
    v_article_id := null;
    v_article_prix := null;
    v_article_max := null;
    if v_campagne.id is not null then
      select ci.id, ci.price_cents, ci.max_per_order into v_article_id, v_article_prix, v_article_max
      from public.campaign_items ci
      where ci.campaign_id = v_campagne.id and ci.product_id = v_produit.id;
    end if;

    if v_article_id is not null then
      v_prix := greatest(least(v_article_prix + (v_prix - v_base), v_regulier), 0);
      v_offre_utilisee := true;
    else
      v_prix := v_regulier;
    end if;

    v_sous_total := v_sous_total + v_prix::bigint * v_quantite;
    v_items := v_items || jsonb_build_object(
      'produit', v_produit.id,
      'nom', v_produit.name,
      'prix', v_prix,
      'regulier', v_regulier,
      'article', v_article_id,
      'quantite', v_quantite,
      'options', v_snapshot,
      'max', v_produit.max_per_order,
      'max_offre', v_article_max,
      'quota', v_produit.daily_quota
    );
  end loop;

  if v_sous_total > 2000000 then
    raise exception 'panier_invalide' using errcode = 'P0001';
  end if;

  for v_q in
    select (i ->> 'produit')::uuid as produit, min(i ->> 'nom') as nom,
      sum((i ->> 'quantite')::integer) as quantite,
      min((i ->> 'max')::integer) as maximum,
      min((i ->> 'max_offre')::integer) as maximum_offre
    from jsonb_array_elements(v_items) i
    group by 1
  loop
    if (v_q.maximum is not null and v_q.quantite > v_q.maximum)
       or (v_q.maximum_offre is not null and v_q.quantite > v_q.maximum_offre) then
      raise exception 'quantite_max' using errcode = 'P0001', detail = v_q.nom;
    end if;
  end loop;

  -- Une commande active par téléphone et par campagne ; le créneau doit
  -- tenir dans la fenêtre de retrait de l'offre.
  if v_offre_utilisee then
    if v_creneau < v_campagne.pickup_starts_at or v_fin > v_campagne.pickup_ends_at then
      raise exception 'creneau_hors_offre' using errcode = 'P0001';
    end if;

    perform pg_advisory_xact_lock(hashtextextended('campagne:' || v_campagne.id || ':' || v_telephone, 0));

    if exists (
      select 1 from public.orders o
      where o.campaign_id = v_campagne.id
        and o.customer_phone = v_telephone
        and o.status <> 'cancelled'
    ) then
      raise exception 'offre_deja_utilisee' using errcode = 'P0001';
    end if;
  end if;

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

  -- Limites de l'offre : acheteurs, puis pièces par produit.
  if v_offre_utilisee then
    v_ok := null;
    update public.campaigns c
    set orders_reserved = c.orders_reserved + 1
    where c.id = v_campagne.id
      and (c.orders_limit is null or c.orders_reserved < c.orders_limit)
    returning 1 into v_ok;

    if v_ok is null then
      raise exception 'offre_epuisee' using errcode = 'P0001';
    end if;

    for v_q in
      select (i ->> 'article')::uuid as article, (i ->> 'produit')::uuid as produit, min(i ->> 'nom') as nom,
        sum((i ->> 'quantite')::integer) as quantite
      from jsonb_array_elements(v_items) i
      where i ->> 'article' is not null
      group by 1, 2
      order by 2
    loop
      v_ok := null;
      update public.campaign_items ci
      set quantity_reserved = ci.quantity_reserved + v_q.quantite
      where ci.id = v_q.article
        and (ci.quantity_limit is null or ci.quantity_reserved + v_q.quantite <= ci.quantity_limit)
      returning 1 into v_ok;

      if v_ok is null then
        raise exception 'offre_epuisee' using errcode = 'P0001', detail = v_q.nom;
      end if;
    end loop;
  end if;

  -- Stock physique : toutes les pièces, en offre ou non, comptent dans le quota
  -- journalier du produit (PHASE_08_SPEC §4.5). Ordre des produits fixe.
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
    pickup_slot_id, pickup_starts_at, pickup_ends_at, campaign_id,
    subtotal_cents, deposit_cents, total_cents, terms_version, terms_accepted_at
  ) values (
    v_business_id, v_store.id, v_numero, v_cle, v_statut, 'at_pickup', 'unpaid',
    v_prenom, v_nom, v_email, v_telephone, v_commentaire,
    v_slot, v_creneau, v_fin, case when v_offre_utilisee then v_campagne.id end,
    v_sous_total, 0, v_sous_total,
    'retrait-v1:' || coalesce(left(md5(v_business.order_terms), 12), 'standard'), now()
  )
  returning o.id, o.public_token into v_order, v_token;

  insert into public.order_items (
    order_id, business_id, product_id, campaign_item_id, product_name,
    unit_price_cents, regular_unit_price_cents, quantity, options, line_total_cents
  )
  select v_order, v_business_id, (i ->> 'produit')::uuid, (i ->> 'article')::uuid, i ->> 'nom',
    (i ->> 'prix')::integer, (i ->> 'regulier')::integer,
    (i ->> 'quantite')::smallint, i -> 'options', (i ->> 'prix')::integer * (i ->> 'quantite')::integer
  from jsonb_array_elements(v_items) with ordinality as l (i, rang)
  order by l.rang;

  insert into public.order_status_history (order_id, business_id, from_status, to_status, actor_type, note)
  values (v_order, v_business_id, null, 'new', 'customer', 'Commande passée sur la boutique');

  if v_statut = 'confirmed' then
    insert into public.order_status_history (order_id, business_id, from_status, to_status, actor_type, note)
    values (v_order, v_business_id, 'new', 'confirmed', 'system', 'Acceptation automatique');
  end if;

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

-- ---------------------------------------------------------------------------
-- Libération : créneau, campagne, articles, puis stock (même ordre que place_order)
-- ---------------------------------------------------------------------------

create or replace function private.release_order_reservations(p_order uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_order public.orders%rowtype;
  v_tz text;
  v_q record;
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

  if v_order.campaign_id is not null then
    update public.campaigns
    set orders_reserved = greatest(orders_reserved - 1, 0)
    where id = v_order.campaign_id;

    for v_q in
      select i.campaign_item_id, i.product_id, sum(i.quantity)::integer as quantite
      from public.order_items i
      where i.order_id = p_order and i.campaign_item_id is not null
      group by 1, 2
      order by 2
    loop
      update public.campaign_items
      set quantity_reserved = greatest(quantity_reserved - v_q.quantite, 0)
      where id = v_q.campaign_item_id;
    end loop;
  end if;

  for v_q in
    select i.product_id, sum(i.quantity)::integer as quantite
    from public.order_items i
    where i.order_id = p_order and i.product_id is not null
    group by 1
    order by 1
  loop
    update public.product_daily_usage u
    set reserved = greatest(u.reserved - v_q.quantite, 0)
    where u.product_id = v_q.product_id
      and u.store_id = v_order.store_id
      and u.pickup_date = (v_order.pickup_starts_at at time zone v_tz)::date;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Transitions : motif d'annulation (matrice inchangée)
-- ---------------------------------------------------------------------------

drop function private.transition_order_status(uuid, public.order_status, text, public.actor_type);

create function private.transition_order_status(
  target_order uuid,
  to_status public.order_status,
  note text,
  actor public.actor_type,
  reason public.cancel_reason default null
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
  set status = to_status,
    cancel_reason = case
      when to_status = 'cancelled' then coalesce(reason, case when v_actor = 'merchant' then 'merchant' else 'other' end::public.cancel_reason)
      else cancel_reason
    end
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

-- Absence : du début du créneau à 48 h après sa fin (PHASE_08_SPEC §6).
create function public.marquer_absent(p_order uuid)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order;
  if not found or not private.has_role(v_order.business_id, array['owner', 'manager', 'staff']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;

  if v_order.status not in ('confirmed', 'preparing', 'ready')
     or v_order.pickup_starts_at is null
     or now() < v_order.pickup_starts_at
     or now() > v_order.pickup_ends_at + interval '48 hours' then
    raise exception 'absence_impossible' using errcode = 'P0001';
  end if;

  perform private.transition_order_status(p_order, 'cancelled', 'Client absent', 'merchant', 'no_show');
end;
$$;

-- ---------------------------------------------------------------------------
-- Campagnes : écriture par le commerçant (owner ou manager)
-- ---------------------------------------------------------------------------

-- Charge utile :
-- { id?, business_id, store_id, intent, nom, slug, description,
--   debut, fin, retrait_debut, retrait_fin, limite_commandes,
--   articles: [ { produit, prix, quantite_max, max_par_commande } ] }
create function public.enregistrer_campagne(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_business uuid := private.lire_uuid(p ->> 'business_id');
  v_store uuid := private.lire_uuid(p ->> 'store_id');
  v_id uuid := private.lire_uuid(p ->> 'id');
  v_intent public.campaign_intent;
  v_nom text := btrim(coalesce(p ->> 'nom', ''));
  v_description text := btrim(coalesce(p ->> 'description', ''));
  v_slug text := lower(btrim(coalesce(p ->> 'slug', '')));
  v_candidat text;
  v_n integer := 1;
  v_debut timestamptz;
  v_fin timestamptz;
  v_retrait_debut timestamptz;
  v_retrait_fin timestamptz;
  v_limite integer;
  v_existante public.campaigns%rowtype;
  v_article jsonb;
  v_produit record;
  v_prix integer;
  v_quantite integer;
  v_max integer;
begin
  if v_business is null or not private.has_role(v_business, array['owner', 'manager']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;

  if v_store is null or not exists (
    select 1 from public.stores s where s.id = v_store and s.business_id = v_business
  ) then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'etablissement';
  end if;

  begin
    v_intent := (p ->> 'intent')::public.campaign_intent;
    v_debut := (p ->> 'debut')::timestamptz;
    v_fin := (p ->> 'fin')::timestamptz;
    v_retrait_debut := (p ->> 'retrait_debut')::timestamptz;
    v_retrait_fin := (p ->> 'retrait_fin')::timestamptz;
    v_limite := nullif(p ->> 'limite_commandes', '')::integer;
  exception when others then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'format';
  end;

  if v_intent is null or v_debut is null or v_fin is null or v_retrait_debut is null or v_retrait_fin is null then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'format';
  end if;
  if char_length(v_nom) not between 1 and 80 or char_length(v_description) > 300 then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'nom';
  end if;
  if v_fin <= v_debut or v_retrait_fin <= v_retrait_debut or v_retrait_fin <= v_debut then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'dates';
  end if;
  if v_limite is not null and v_limite not between 1 and 10000 then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'limite';
  end if;
  if jsonb_typeof(p -> 'articles') is distinct from 'array' or jsonb_array_length(p -> 'articles') > 20 then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'articles';
  end if;

  v_slug := regexp_replace(regexp_replace(v_slug, '[^a-z0-9-]+', '-', 'g'), '-+', '-', 'g');
  v_slug := btrim(left(v_slug, 50), '-');
  if v_slug = '' then
    v_slug := 'offre';
  end if;

  if v_id is not null then
    select * into v_existante from public.campaigns
    where id = v_id and business_id = v_business
    for update;
    if not found then
      raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'introuvable';
    end if;
    if v_existante.status <> 'draft' then
      raise exception 'campagne_figee' using errcode = 'P0001';
    end if;
  end if;

  v_candidat := v_slug;
  while exists (
    select 1 from public.campaigns c
    where c.business_id = v_business and c.slug = v_candidat and c.id is distinct from v_id
  ) loop
    v_n := v_n + 1;
    v_candidat := v_slug || '-' || v_n;
  end loop;

  if v_id is null then
    insert into public.campaigns (
      business_id, store_id, intent, name, slug, description,
      starts_at, ends_at, pickup_starts_at, pickup_ends_at, orders_limit
    ) values (
      v_business, v_store, v_intent, v_nom, v_candidat, v_description,
      v_debut, v_fin, v_retrait_debut, v_retrait_fin, v_limite
    )
    returning id into v_id;
  else
    update public.campaigns
    set store_id = v_store, intent = v_intent, name = v_nom, slug = v_candidat, description = v_description,
      starts_at = v_debut, ends_at = v_fin, pickup_starts_at = v_retrait_debut, pickup_ends_at = v_retrait_fin,
      orders_limit = v_limite
    where id = v_id;

    delete from public.campaign_items where campaign_id = v_id;
  end if;

  for v_article in select value from jsonb_array_elements(p -> 'articles') loop
    begin
      v_prix := (v_article ->> 'prix')::integer;
      v_quantite := nullif(v_article ->> 'quantite_max', '')::integer;
      v_max := nullif(v_article ->> 'max_par_commande', '')::integer;
    exception when others then
      raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'article';
    end;

    select pr.id, pr.name, coalesce(a.price_override_cents, pr.base_price_cents) as prix
    into v_produit
    from public.products pr
    left join public.product_store_availability a on a.product_id = pr.id and a.store_id = v_store
    where pr.id = private.lire_uuid(v_article ->> 'produit')
      and pr.business_id = v_business
      and pr.status = 'active';

    if not found then
      raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'produit';
    end if;
    if v_prix is null or v_prix < 0 or v_prix >= v_produit.prix then
      raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'prix:' || v_produit.name;
    end if;
    if (v_quantite is not null and v_quantite not between 1 and 9999)
       or (v_max is not null and v_max not between 1 and 99) then
      raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'quantite:' || v_produit.name;
    end if;

    begin
      insert into public.campaign_items (
        campaign_id, business_id, product_id, price_cents, reference_price_cents, quantity_limit, max_per_order
      ) values (v_id, v_business, v_produit.id, v_prix, v_produit.prix, v_quantite, v_max);
    exception when unique_violation then
      raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'doublon:' || v_produit.name;
    end;
  end loop;

  return v_id;
end;
$$;

create function public.publier_campagne(p_campaign uuid)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_campagne public.campaigns%rowtype;
  v_tz text;
  v_jour date;
  v_q record;
begin
  select * into v_campagne from public.campaigns where id = p_campaign for update;
  if not found or not private.has_role(v_campagne.business_id, array['owner', 'manager']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;

  if v_campagne.status <> 'draft' then
    raise exception 'campagne_figee' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.businesses b
    where b.id = v_campagne.business_id and b.status = 'published' and b.deleted_at is null
  ) then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'boutique';
  end if;

  if not private.droit_campagnes(v_campagne.business_id) then
    raise exception 'offre_indisponible' using errcode = 'P0001';
  end if;

  if v_campagne.ends_at <= now() then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'dates';
  end if;

  if not exists (select 1 from public.campaign_items where campaign_id = p_campaign) then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'articles';
  end if;

  if v_campagne.intent = 'first_buyers' and v_campagne.orders_limit is null then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'limite';
  end if;

  if v_campagne.intent = 'unsold' and exists (
    select 1 from public.campaign_items where campaign_id = p_campaign and quantity_limit is null
  ) then
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'quantite';
  end if;

  -- Le prix habituel a pu changer depuis le brouillon : on le relit.
  update public.campaign_items ci
  set reference_price_cents = coalesce(a.price_override_cents, pr.base_price_cents)
  from public.products pr
  left join public.product_store_availability a on a.product_id = pr.id and a.store_id = v_campagne.store_id
  where ci.campaign_id = p_campaign and pr.id = ci.product_id
    and ci.price_cents < coalesce(a.price_override_cents, pr.base_price_cents);

  for v_q in
    select pr.name
    from public.campaign_items ci
    join public.products pr on pr.id = ci.product_id
    left join public.product_store_availability a on a.product_id = pr.id and a.store_id = v_campagne.store_id
    where ci.campaign_id = p_campaign
      and (pr.status <> 'active' or ci.price_cents >= coalesce(a.price_override_cents, pr.base_price_cents))
  loop
    raise exception 'campagne_invalide' using errcode = 'P0001', detail = 'prix:' || v_q.name;
  end loop;

  -- Stock déclaré : une offre d'un jour ne promet pas plus que le reste du quota.
  select b.timezone into v_tz from public.businesses b where b.id = v_campagne.business_id;
  v_jour := (v_campagne.pickup_starts_at at time zone v_tz)::date;

  if v_jour = ((v_campagne.pickup_ends_at - interval '1 second') at time zone v_tz)::date then
    for v_q in
      select pr.name
      from public.campaign_items ci
      join public.products pr on pr.id = ci.product_id
      join public.product_store_availability a on a.product_id = ci.product_id and a.store_id = v_campagne.store_id
      left join public.product_daily_usage u
        on u.product_id = ci.product_id and u.store_id = v_campagne.store_id and u.pickup_date = v_jour
      where ci.campaign_id = p_campaign
        and ci.quantity_limit is not null
        and a.daily_quota is not null
        and ci.quantity_limit > a.daily_quota - coalesce(u.reserved, 0)
    loop
      raise exception 'stock_insuffisant' using errcode = 'P0001', detail = v_q.name;
    end loop;
  end if;

  update public.campaigns
  set status = 'published', published_at = now()
  where id = p_campaign;
end;
$$;

create function public.cloturer_campagne(p_campaign uuid)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_campagne public.campaigns%rowtype;
begin
  select * into v_campagne from public.campaigns where id = p_campaign for update;
  if not found or not private.has_role(v_campagne.business_id, array['owner', 'manager']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  if v_campagne.status <> 'published' then
    raise exception 'campagne_figee' using errcode = 'P0001';
  end if;
  if v_campagne.closed_at is null then
    update public.campaigns set closed_at = now() where id = p_campaign;
  end if;
end;
$$;

create function public.archiver_campagne(p_campaign uuid)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_campagne public.campaigns%rowtype;
begin
  select * into v_campagne from public.campaigns where id = p_campaign for update;
  if not found or not private.has_role(v_campagne.business_id, array['owner', 'manager']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;

  if v_campagne.status = 'draft' then
    delete from public.campaigns where id = p_campaign;
  elsif v_campagne.status = 'published' and (v_campagne.closed_at is not null or v_campagne.ends_at <= now()) then
    update public.campaigns set status = 'archived' where id = p_campaign;
  elsif v_campagne.status <> 'archived' then
    raise exception 'campagne_en_cours' using errcode = 'P0001';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Droits
-- ---------------------------------------------------------------------------

revoke all on function private.order_items_prix_habituel() from public, anon, authenticated;
revoke all on function private.offre_campagnes(text) from public, anon, authenticated;
revoke all on function private.droit_campagnes(uuid) from public, anon, authenticated;
revoke all on function private.transition_order_status(uuid, public.order_status, text, public.actor_type, public.cancel_reason) from public, anon, authenticated;
revoke all on function public.marquer_absent(uuid) from public, anon, authenticated;
revoke all on function public.enregistrer_campagne(jsonb) from public, anon, authenticated;
revoke all on function public.publier_campagne(uuid) from public, anon, authenticated;
revoke all on function public.cloturer_campagne(uuid) from public, anon, authenticated;
revoke all on function public.archiver_campagne(uuid) from public, anon, authenticated;

grant execute on function private.offre_campagnes(text) to service_role;
grant execute on function private.droit_campagnes(uuid) to service_role;
grant execute on function private.transition_order_status(uuid, public.order_status, text, public.actor_type, public.cancel_reason) to service_role;
grant execute on function public.marquer_absent(uuid) to authenticated, service_role;
grant execute on function public.enregistrer_campagne(jsonb) to authenticated, service_role;
grant execute on function public.publier_campagne(uuid) to authenticated, service_role;
grant execute on function public.cloturer_campagne(uuid) to authenticated, service_role;
grant execute on function public.archiver_campagne(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Noms hérités des tables de précommande
-- ---------------------------------------------------------------------------

alter table public.campaigns rename constraint preorder_campaigns_pkey to campaigns_pkey;
alter table public.campaigns rename constraint preorder_campaigns_business_id_slug_key to campaigns_business_id_slug_key;
alter table public.campaigns rename constraint preorder_campaigns_id_business_id_key to campaigns_id_business_id_key;
alter table public.campaigns rename constraint preorder_campaigns_business_id_fkey to campaigns_business_id_fkey;
alter table public.campaign_items rename constraint preorder_items_pkey to campaign_items_pkey;
alter table public.campaign_items rename constraint preorder_items_id_business_id_key to campaign_items_id_business_id_key;
alter table public.campaign_items rename constraint preorder_items_campaign_id_business_id_fkey to campaign_items_campaign_id_business_id_fkey;
alter table public.campaign_items rename constraint preorder_items_product_id_business_id_fkey to campaign_items_product_id_business_id_fkey;
alter trigger preorder_campaigns_business_id on public.campaigns rename to campaigns_business_id;
alter trigger preorder_campaigns_touch on public.campaigns rename to campaigns_touch;
alter trigger preorder_items_business_id on public.campaign_items rename to campaign_items_business_id;
alter trigger preorder_items_touch on public.campaign_items rename to campaign_items_touch;
