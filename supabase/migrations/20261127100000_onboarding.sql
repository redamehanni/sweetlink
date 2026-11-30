-- Phase 4 : inscription, onboarding, vérification du mobile, demande d'essai.
-- Toutes les fonctions de ce fichier sont réservées au rôle service, sauf
-- my_trial_status et contest_trial_decision, appelées par le propriétaire.

-- ---------------------------------------------------------------------------
-- Colonnes
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column phone_verified_at timestamptz,
  add constraint profiles_phone_e164 check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$');

alter table public.businesses
  add column ape_code text,
  add constraint businesses_ape_code check (ape_code is null or ape_code ~ '^[0-9]{2}\.[0-9]{2}[A-Z0-9]?$');

-- ---------------------------------------------------------------------------
-- Droits par colonne. La policy de mise à jour autorise le propriétaire,
-- mais SIRET, SIREN, vérifications, statut et slug ne passent que par le serveur.
-- ---------------------------------------------------------------------------

revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

revoke update on public.businesses from authenticated;
grant update (
  name, description, logo_path, cover_path, address_line, postal_code, city,
  phone, contact_email, instagram_handle, website_url,
  pickup_payment_enabled, auto_confirm_orders, order_terms
) on public.businesses to authenticated;

-- ---------------------------------------------------------------------------
-- Profil créé à l'inscription : le mobile saisi est conservé, non vérifié.
-- ---------------------------------------------------------------------------

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_mobile text := new.raw_user_meta_data ->> 'mobile';
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 120),
    case when v_mobile ~ '^\+[1-9][0-9]{7,14}$' then v_mobile end
  );
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Journal de sécurité et cache Sirene
-- ---------------------------------------------------------------------------

create function private.exiger_role_service()
returns void
language plpgsql
stable
set search_path = pg_catalog
as $$
begin
  if coalesce(auth.role(), '') not in ('service_role', '') then
    raise exception 'acces_refuse' using errcode = 'P0001';
  end if;
end;
$$;

create function private.log_security_event(
  p_type text,
  p_business uuid,
  p_user uuid,
  p_ip_hmac text,
  p_device_hmac text,
  p_metadata jsonb
)
returns void
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
begin
  perform private.exiger_role_service();
  if p_type !~ '^[a-z_]{3,40}$' then
    raise exception 'type_invalide' using errcode = 'P0001';
  end if;
  insert into private.security_events (type, business_id, user_id, ip_hmac, device_hmac, metadata)
  values (p_type, p_business, p_user, p_ip_hmac, p_device_hmac, coalesce(p_metadata, '{}'::jsonb));
end;
$$;

create function private.sirene_cache_get(p_siret text, p_max_age interval)
returns jsonb
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
declare
  v_payload jsonb;
begin
  perform private.exiger_role_service();
  select payload into v_payload
  from private.sirene_lookups
  where siret = p_siret and fetched_at > now() - p_max_age;
  return v_payload;
end;
$$;

create function private.sirene_cache_put(p_siret text, p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
begin
  perform private.exiger_role_service();
  insert into private.sirene_lookups (siret, payload, fetched_at)
  values (p_siret, p_payload, now())
  on conflict (siret) do update set payload = excluded.payload, fetched_at = excluded.fetched_at;
end;
$$;

-- ---------------------------------------------------------------------------
-- Création de l'entreprise et de son premier établissement
-- ---------------------------------------------------------------------------

create function private.create_business_for_owner(
  p_user uuid,
  p_name text,
  p_slug_base text,
  p_siret text,
  p_sirene_verified boolean,
  p_legal_name text,
  p_ape_code text,
  p_address_line text,
  p_postal_code text,
  p_city text,
  p_phone text,
  p_contact_email text,
  p_description text,
  p_instagram text,
  p_website text
)
returns uuid
language plpgsql
security definer
set search_path = public, private, extensions, pg_catalog
as $$
declare
  v_id uuid;
  v_base text;
  v_slug text;
  v_n integer := 1;
begin
  perform private.exiger_role_service();

  if not exists (select 1 from auth.users where id = p_user and email_confirmed_at is not null) then
    raise exception 'email_non_confirme' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles where id = p_user and phone_verified_at is not null) then
    raise exception 'mobile_non_verifie' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.business_members where user_id = p_user) then
    raise exception 'deja_membre' using errcode = 'P0001';
  end if;
  if p_siret is null or p_siret !~ '^[0-9]{14}$' then
    raise exception 'siret_invalide' using errcode = 'P0001';
  end if;

  v_base := left(coalesce(p_slug_base, ''), 40);
  v_base := regexp_replace(v_base, '-+$', '');
  if v_base !~ '^[a-z0-9](-?[a-z0-9])*$' or char_length(v_base) < 3 then
    v_base := 'boutique';
  end if;

  loop
    v_slug := case when v_n = 1 then v_base else v_base || '-' || v_n end;
    exit when not exists (select 1 from public.businesses where slug = v_slug)
      and not exists (select 1 from public.reserved_slugs where slug = v_slug);
    v_n := v_n + 1;
    if v_n > 99 then
      v_slug := v_base || '-' || substr(md5(gen_random_uuid()::text), 1, 6);
      exit;
    end if;
  end loop;

  insert into public.businesses (
    slug, name, legal_name, siret, siren, siret_verified_at, ape_code,
    address_line, postal_code, city, phone, contact_email,
    description, instagram_handle, website_url, onboarding_step
  ) values (
    v_slug, btrim(p_name), nullif(btrim(p_legal_name), ''), p_siret, left(p_siret, 9),
    case when p_sirene_verified then now() end, p_ape_code,
    p_address_line, p_postal_code, p_city, p_phone, p_contact_email,
    coalesce(p_description, ''), p_instagram, p_website, 3
  )
  returning id into v_id;

  insert into public.business_members (business_id, user_id, role)
  values (v_id, p_user, 'owner');

  insert into public.stores (business_id, slug, name, address_line, postal_code, city, phone, siret)
  values (v_id, 'principal', btrim(p_name), p_address_line, p_postal_code, p_city, p_phone, p_siret);

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Codes SMS. Le code n'est jamais stocké : seulement son HMAC.
-- La comparaison en temps constant est faite par le serveur applicatif.
-- ---------------------------------------------------------------------------

create function private.issue_phone_code(
  p_user uuid,
  p_phone_hmac text,
  p_phone_encrypted text,
  p_code_hmac text,
  p_daily_cap integer
)
returns table (status text, daily_count integer)
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
#variable_conflict use_column
declare
  v_last timestamptz;
  v_count integer;
  v_alerte integer;
begin
  perform private.exiger_role_service();
  if p_daily_cap is null or p_daily_cap < 1 then
    raise exception 'plafond_invalide' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('sms:' || p_user::text, 0));

  select max(created_at) into v_last from private.phone_verifications where user_id = p_user;
  if v_last is not null and v_last > now() - interval '60 seconds' then
    return query select 'cooldown'::text, null::integer;
    return;
  end if;

  if (select count(*) from private.phone_verifications
      where phone_hmac = p_phone_hmac and created_at > now() - interval '1 hour') >= 3 then
    return query select 'phone_hour'::text, null::integer;
    return;
  end if;
  if (select count(*) from private.phone_verifications
      where phone_hmac = p_phone_hmac and created_at > now() - interval '1 day') >= 5 then
    return query select 'phone_day'::text, null::integer;
    return;
  end if;
  if (select count(*) from private.phone_verifications
      where user_id = p_user and created_at > now() - interval '1 day') >= 10 then
    return query select 'user_day'::text, null::integer;
    return;
  end if;

  insert into private.rate_limits as limite (key, window_start, count)
  values ('sms:global', date_trunc('day', now()), 1)
  on conflict (key, window_start) do update set count = limite.count + 1
  returning count into v_count;

  v_alerte := ceil(p_daily_cap * 0.8);
  if v_count = v_alerte then
    insert into private.security_events (type, metadata)
    values ('sms_cap_warning', jsonb_build_object('count', v_count, 'cap', p_daily_cap));
  end if;
  if v_count > p_daily_cap then
    if v_count = p_daily_cap + 1 then
      insert into private.security_events (type, metadata)
      values ('sms_cap_reached', jsonb_build_object('cap', p_daily_cap));
    end if;
    return query select 'cap'::text, v_count;
    return;
  end if;

  update private.phone_verifications
  set expires_at = least(expires_at, now())
  where user_id = p_user and consumed_at is null;

  insert into private.phone_verifications (user_id, phone_hmac, phone_e164_encrypted, code_hmac, expires_at)
  values (p_user, p_phone_hmac, p_phone_encrypted, p_code_hmac, now() + interval '10 minutes');

  return query select 'ok'::text, v_count;
end;
$$;

create function private.phone_code_attempt(p_user uuid)
returns table (status text, verification_id uuid, code_hmac text, phone_encrypted text)
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
#variable_conflict use_column
declare
  v_row private.phone_verifications%rowtype;
begin
  perform private.exiger_role_service();

  select * into v_row
  from private.phone_verifications
  where user_id = p_user and consumed_at is null
  order by created_at desc
  limit 1
  for update;

  if not found then
    return query select 'none'::text, null::uuid, null::text, null::text;
    return;
  end if;
  if v_row.expires_at <= now() then
    return query select 'expired'::text, null::uuid, null::text, null::text;
    return;
  end if;
  if v_row.attempts >= 5 then
    return query select 'locked'::text, null::uuid, null::text, null::text;
    return;
  end if;

  update private.phone_verifications set attempts = attempts + 1 where id = v_row.id;

  return query select 'ok'::text, v_row.id, v_row.code_hmac, v_row.phone_e164_encrypted;
end;
$$;

create function private.confirm_phone_code(p_verification uuid, p_user uuid, p_phone_e164 text)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  perform private.exiger_role_service();
  if p_phone_e164 !~ '^\+[1-9][0-9]{7,14}$' then
    raise exception 'mobile_invalide' using errcode = 'P0001';
  end if;

  update private.phone_verifications
  set consumed_at = now()
  where id = p_verification
    and user_id = p_user
    and consumed_at is null
    and expires_at > now()
    and attempts <= 5;

  if not found then
    raise exception 'code_expire' using errcode = 'P0001';
  end if;

  update public.profiles
  set phone = p_phone_e164, phone_verified_at = now()
  where id = p_user;
end;
$$;

-- ---------------------------------------------------------------------------
-- Demande d'essai : signaux, décision, attribution atomique.
-- ---------------------------------------------------------------------------

update private.fraud_rules
set params = params || '{"food_prefixes":["10.","11.","46.3","47.1","47.2","56."]}'::jsonb
where code = 'APE_NOT_FOOD';

create function private.add_fraud_signal(p_application uuid, p_code text, p_evidence jsonb)
returns void
language sql
security definer
set search_path = private, pg_catalog
as $$
  insert into private.fraud_signals (application_id, code, weight, evidence)
  select p_application, r.code, r.weight, coalesce(p_evidence, '{}'::jsonb)
  from private.fraud_rules r
  where r.code = p_code and r.is_enabled;
$$;

create function private.request_trial(
  p_business uuid,
  p_user uuid,
  p_sirene_state text,
  p_ape_code text,
  p_email_hmac text,
  p_phone_hmac text,
  p_device_hmac text,
  p_ip_hmac text,
  p_address_hmac text,
  p_disposable_email boolean
)
returns table (application_id uuid, decision public.trial_decision, trial_ends_at timestamptz)
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
#variable_conflict use_column
declare
  v_business public.businesses%rowtype;
  v_app private.trial_applications%rowtype;
  v_decision public.trial_decision;
  v_prefixes jsonb;
  v_ends timestamptz;
begin
  perform private.exiger_role_service();

  if p_sirene_state is null or p_sirene_state not in ('active', 'inactive', 'not_found', 'unavailable') then
    raise exception 'etat_sirene_invalide' using errcode = 'P0001';
  end if;

  select * into v_business from public.businesses where id = p_business and deleted_at is null for update;
  if not found then
    raise exception 'entreprise_introuvable' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.business_members
    where business_id = p_business and user_id = p_user and role = 'owner'
  ) then
    raise exception 'acces_refuse' using errcode = 'P0001';
  end if;
  if v_business.siren is null then
    raise exception 'siren_requis' using errcode = 'P0001';
  end if;

  select * into v_app
  from private.trial_applications
  where business_id = p_business
  order by created_at desc
  limit 1
  for update;

  if found and v_app.status <> 'pending' then
    select s.trial_ends_at into v_ends
    from public.subscriptions s
    where s.business_id = p_business and s.source = 'trial'
    order by s.created_at desc
    limit 1;
    return query select v_app.id, v_app.status, v_ends;
    return;
  end if;

  if p_sirene_state = 'active' and v_business.siret_verified_at is null then
    update public.businesses
    set siret_verified_at = now(), ape_code = coalesce(p_ape_code, ape_code)
    where id = p_business;
  end if;

  if v_app.id is null then
    insert into private.trial_applications (business_id, siren, siret)
    values (p_business, v_business.siren, v_business.siret)
    returning * into v_app;
  end if;

  if p_sirene_state = 'unavailable' then
    update private.trial_applications set reason = 'sirene_indisponible' where id = v_app.id;
    insert into private.security_events (type, business_id, user_id, ip_hmac, device_hmac, metadata)
    values ('trial_pending', p_business, p_user, p_ip_hmac, p_device_hmac,
            jsonb_build_object('application_id', v_app.id, 'reason', 'sirene_indisponible'));
    return query select v_app.id, 'pending'::public.trial_decision, null::timestamptz;
    return;
  end if;

  delete from private.fraud_signals where fraud_signals.application_id = v_app.id;

  if exists (select 1 from private.trial_registry where siren = v_business.siren) then
    perform private.add_fraud_signal(v_app.id, 'SIREN_ALREADY_TRIALED', jsonb_build_object('siren', v_business.siren));
  end if;
  if p_sirene_state = 'inactive' then
    perform private.add_fraud_signal(v_app.id, 'SIRET_INACTIVE', jsonb_build_object('siret', v_business.siret));
  elsif p_sirene_state = 'not_found' then
    perform private.add_fraud_signal(v_app.id, 'SIRET_NOT_FOUND', jsonb_build_object('siret', v_business.siret));
  end if;

  if p_phone_hmac is not null and exists (
    select 1 from private.identity_fingerprints
    where kind = 'phone' and value_hmac = p_phone_hmac and business_id is distinct from p_business
  ) then
    perform private.add_fraud_signal(v_app.id, 'PHONE_SEEN_ON_TRIAL', '{}'::jsonb);
  end if;
  if p_email_hmac is not null and exists (
    select 1 from private.identity_fingerprints
    where kind = 'email' and value_hmac = p_email_hmac and business_id is distinct from p_business
  ) then
    perform private.add_fraud_signal(v_app.id, 'EMAIL_SEEN_ON_TRIAL', '{}'::jsonb);
  end if;
  if p_address_hmac is not null and exists (
    select 1 from private.identity_fingerprints
    where kind = 'address' and value_hmac = p_address_hmac and business_id is distinct from p_business
  ) then
    perform private.add_fraud_signal(v_app.id, 'ADDRESS_MATCH', '{}'::jsonb);
  end if;
  if p_device_hmac is not null and exists (
    select 1 from private.identity_fingerprints
    where kind = 'device' and value_hmac = p_device_hmac and business_id is distinct from p_business
  ) then
    perform private.add_fraud_signal(v_app.id, 'DEVICE_SEEN', '{}'::jsonb);
  end if;
  if coalesce(p_disposable_email, false) then
    perform private.add_fraud_signal(v_app.id, 'DISPOSABLE_EMAIL', '{}'::jsonb);
  end if;
  if p_device_hmac is not null and (
    select count(*) from private.security_events
    where type = 'signup' and device_hmac = p_device_hmac and created_at > now() - interval '7 days'
  ) >= 2 then
    perform private.add_fraud_signal(v_app.id, 'SIGNUP_VELOCITY', '{}'::jsonb);
  end if;
  if p_ip_hmac is not null and (
    select count(*) from private.security_events
    where type = 'signup' and ip_hmac = p_ip_hmac and created_at > now() - interval '7 days'
  ) > 3 then
    perform private.add_fraud_signal(v_app.id, 'IP_VELOCITY', '{}'::jsonb);
  end if;

  select params -> 'food_prefixes' into v_prefixes from private.fraud_rules where code = 'APE_NOT_FOOD';
  if p_ape_code is not null and v_prefixes is not null and not exists (
    select 1 from jsonb_array_elements_text(v_prefixes) as prefixe
    where p_ape_code like prefixe || '%'
  ) then
    perform private.add_fraud_signal(v_app.id, 'APE_NOT_FOOD', jsonb_build_object('ape', p_ape_code));
  end if;

  v_decision := private.evaluate_trial_application(v_app.id);

  if v_decision = 'approved' then
    begin
      perform private.grant_trial(p_business, 'automatic');
    exception when sqlstate 'P0001' then
      if sqlerrm <> 'essai_deja_accorde' then
        raise;
      end if;
      perform private.add_fraud_signal(v_app.id, 'SIREN_ALREADY_TRIALED', jsonb_build_object('siren', v_business.siren));
      update private.trial_applications
      set status = 'refused', decision = 'refused', reason = 'siren_deja_essaye'
      where id = v_app.id;
      v_decision := 'refused';
    end;
  end if;

  if v_decision = 'approved' then
    insert into private.identity_fingerprints (business_id, kind, value_hmac)
    select p_business, f.kind, f.valeur
    from (values
      ('email', p_email_hmac),
      ('phone', p_phone_hmac),
      ('device', p_device_hmac),
      ('ip_prefix', p_ip_hmac),
      ('address', p_address_hmac)
    ) as f(kind, valeur)
    where f.valeur is not null;

    select s.trial_ends_at into v_ends
    from public.subscriptions s
    where s.business_id = p_business and s.source = 'trial'
    order by s.created_at desc
    limit 1;
  end if;

  return query select v_app.id, v_decision, v_ends;
end;
$$;

-- ---------------------------------------------------------------------------
-- Côté commerçant : statut de sa propre demande, sans score ni signaux.
-- ---------------------------------------------------------------------------

create function public.my_trial_status(target_business uuid)
returns table (decision public.trial_decision, requested_at timestamptz, trial_ends_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, private, pg_catalog
as $$
#variable_conflict use_column
begin
  if not private.has_role(target_business, array['owner']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = 'P0001';
  end if;

  return query
  select
    a.status,
    a.created_at,
    (select s.trial_ends_at from public.subscriptions s
     where s.business_id = target_business and s.source = 'trial'
     order by s.created_at desc limit 1)
  from private.trial_applications a
  where a.business_id = target_business
  order by a.created_at desc
  limit 1;
end;
$$;

create function public.contest_trial_decision(target_business uuid, message text)
returns uuid
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_status public.trial_decision;
  v_ticket uuid;
  v_sujet constant text := 'Contestation de la décision d''essai gratuit';
begin
  if not private.has_role(target_business, array['owner']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = 'P0001';
  end if;
  if message is null or char_length(btrim(message)) not between 10 and 2000 then
    raise exception 'message_invalide' using errcode = 'P0001';
  end if;

  select status into v_status
  from private.trial_applications
  where business_id = target_business
  order by created_at desc
  limit 1;

  if v_status is null or v_status not in ('refused', 'manual_review', 'extra_verification') then
    raise exception 'contestation_impossible' using errcode = 'P0001';
  end if;

  select id into v_ticket
  from public.support_tickets
  where business_id = target_business and subject = v_sujet and status <> 'closed'
  limit 1;

  if v_ticket is null then
    insert into public.support_tickets (business_id, opened_by, subject, priority)
    values (target_business, auth.uid(), v_sujet, 'high')
    returning id into v_ticket;
  end if;

  insert into public.support_messages (ticket_id, author_user_id, body)
  values (v_ticket, auth.uid(), btrim(message));

  insert into private.security_events (type, business_id, user_id, metadata)
  values ('trial_contest', target_business, auth.uid(), jsonb_build_object('ticket_id', v_ticket));

  return v_ticket;
end;
$$;

-- ---------------------------------------------------------------------------
-- Enveloppes appelables par l'API (rôle service uniquement)
-- ---------------------------------------------------------------------------

create function public.log_security_event(
  p_type text, p_business uuid default null, p_user uuid default null, p_ip_hmac text default null,
  p_device_hmac text default null, p_metadata jsonb default '{}'
)
returns void
language sql
security definer
set search_path = public, pg_catalog
as $$
  select private.log_security_event(p_type, p_business, p_user, p_ip_hmac, p_device_hmac, p_metadata);
$$;

create function public.sirene_cache_get(p_siret text, p_max_age interval)
returns jsonb
language sql
security definer
set search_path = public, pg_catalog
as $$
  select private.sirene_cache_get(p_siret, p_max_age);
$$;

create function public.sirene_cache_put(p_siret text, p_payload jsonb)
returns void
language sql
security definer
set search_path = public, pg_catalog
as $$
  select private.sirene_cache_put(p_siret, p_payload);
$$;

create function public.create_business_for_owner(
  p_user uuid, p_name text, p_slug_base text, p_siret text, p_sirene_verified boolean,
  p_legal_name text default null, p_ape_code text default null, p_address_line text default null,
  p_postal_code text default null, p_city text default null, p_phone text default null,
  p_contact_email text default null, p_description text default null, p_instagram text default null,
  p_website text default null
)
returns uuid
language sql
security definer
set search_path = public, pg_catalog
as $$
  select private.create_business_for_owner(
    p_user, p_name, p_slug_base, p_siret, p_sirene_verified, p_legal_name, p_ape_code,
    p_address_line, p_postal_code, p_city, p_phone, p_contact_email, p_description,
    p_instagram, p_website
  );
$$;

create function public.issue_phone_code(
  p_user uuid, p_phone_hmac text, p_phone_encrypted text, p_code_hmac text, p_daily_cap integer
)
returns table (status text, daily_count integer)
language sql
security definer
set search_path = public, pg_catalog
as $$
  select * from private.issue_phone_code(p_user, p_phone_hmac, p_phone_encrypted, p_code_hmac, p_daily_cap);
$$;

create function public.phone_code_attempt(p_user uuid)
returns table (status text, verification_id uuid, code_hmac text, phone_encrypted text)
language sql
security definer
set search_path = public, pg_catalog
as $$
  select * from private.phone_code_attempt(p_user);
$$;

create function public.confirm_phone_code(p_verification uuid, p_user uuid, p_phone_e164 text)
returns void
language sql
security definer
set search_path = public, pg_catalog
as $$
  select private.confirm_phone_code(p_verification, p_user, p_phone_e164);
$$;

create function public.request_trial(
  p_business uuid, p_user uuid, p_sirene_state text, p_ape_code text default null,
  p_email_hmac text default null, p_phone_hmac text default null, p_device_hmac text default null,
  p_ip_hmac text default null, p_address_hmac text default null, p_disposable_email boolean default false
)
returns table (application_id uuid, decision public.trial_decision, trial_ends_at timestamptz)
language sql
security definer
set search_path = public, pg_catalog
as $$
  select * from private.request_trial(
    p_business, p_user, p_sirene_state, p_ape_code, p_email_hmac, p_phone_hmac,
    p_device_hmac, p_ip_hmac, p_address_hmac, p_disposable_email
  );
$$;

-- ---------------------------------------------------------------------------
-- Droits d'exécution. Supabase accorde par défaut l'exécution à anon et
-- authenticated sur les nouvelles fonctions : on la retire explicitement.
-- ---------------------------------------------------------------------------

do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private')
      and p.proname in (
        'exiger_role_service', 'log_security_event', 'sirene_cache_get', 'sirene_cache_put',
        'create_business_for_owner', 'issue_phone_code', 'phone_code_attempt',
        'confirm_phone_code', 'add_fraud_signal', 'request_trial',
        'my_trial_status', 'contest_trial_decision'
      )
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.signature);
    execute format('grant execute on function %s to service_role', f.signature);
  end loop;
end;
$$;

grant execute on function public.my_trial_status(uuid) to authenticated;
grant execute on function public.contest_trial_decision(uuid, text) to authenticated;
