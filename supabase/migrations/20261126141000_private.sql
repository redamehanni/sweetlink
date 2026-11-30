-- Données antifraude et fonctions de sécurité.
-- Aucune clé étrangère vers public.businesses dans le registre des essais :
-- supprimer un compte ne redonne pas le droit à l'essai.

create table private.order_counters (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  last_value integer not null default 0,
  constraint order_counters_value check (last_value >= 0)
);

create table private.trial_registry (
  id uuid primary key default gen_random_uuid(),
  siren text not null unique,
  first_trial_business_id uuid,
  business_name_snapshot text not null,
  trial_started_at timestamptz not null,
  trial_ends_at timestamptz not null,
  trial_ended_at timestamptz,
  trial_status public.trial_status not null,
  granted_by text not null,
  created_at timestamptz not null default now(),
  constraint trial_registry_siren check (siren ~ '^[0-9]{9}$'),
  constraint trial_registry_window check (trial_ends_at > trial_started_at),
  constraint trial_registry_granted_by check (granted_by ~ '^(automatic|admin:[0-9a-f-]{36})$')
);

create table private.trial_applications (
  id uuid primary key default gen_random_uuid(),
  business_id uuid,
  siren text not null,
  siret text,
  status public.trial_decision not null default 'pending',
  score integer,
  decision public.trial_decision,
  decided_by text,
  decided_at timestamptz,
  reason text,
  document_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trial_applications_siren check (siren ~ '^[0-9]{9}$'),
  constraint trial_applications_siret check (siret is null or siret ~ '^[0-9]{14}$')
);

create table private.fraud_rules (
  code text primary key,
  weight integer not null,
  is_enabled boolean not null default true,
  params jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fraud_rules_weight check (weight >= 0)
);

create table private.fraud_thresholds (
  decision public.trial_decision primary key,
  min_score integer not null unique,
  constraint fraud_thresholds_score check (min_score >= 0),
  constraint fraud_thresholds_decision check (decision <> 'pending')
);

create table private.fraud_signals (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references private.trial_applications (id) on delete cascade,
  code text not null,
  weight integer not null,
  evidence jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint fraud_signals_weight check (weight >= 0)
);

create table private.identity_fingerprints (
  id uuid primary key default gen_random_uuid(),
  business_id uuid,
  kind text not null,
  value_hmac text not null,
  created_at timestamptz not null default now(),
  constraint identity_fingerprints_kind check (
    kind in ('email', 'phone', 'device', 'ip_prefix', 'card', 'address')
  )
);

create index identity_fingerprints_lookup_idx
  on private.identity_fingerprints (kind, value_hmac);

create table private.phone_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  phone_hmac text not null,
  phone_e164_encrypted text,
  code_hmac text not null,
  expires_at timestamptz not null,
  attempts smallint not null default 0,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint phone_verifications_attempts check (attempts >= 0)
);

create table private.sirene_lookups (
  siret text primary key,
  payload jsonb not null,
  fetched_at timestamptz not null default now(),
  constraint sirene_lookups_siret check (siret ~ '^[0-9]{14}$')
);

create table private.security_events (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  business_id uuid,
  user_id uuid,
  ip_hmac text,
  device_hmac text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index security_events_created_idx on private.security_events (created_at);

create table private.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start),
  constraint rate_limits_count check (count >= 0)
);

-- ---------------------------------------------------------------------------
-- Aides d'appartenance
-- ---------------------------------------------------------------------------

create function private.is_member(target_business uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select exists (
    select 1
    from public.business_members
    where business_id = target_business
      and user_id = auth.uid()
  );
$$;

create function private.has_role(target_business uuid, allowed public.member_role[])
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select exists (
    select 1
    from public.business_members
    where business_id = target_business
      and user_id = auth.uid()
      and role = any (allowed)
  );
$$;

create function private.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select exists (
    select 1 from public.platform_admins where user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Droits d'offre. L'expiration d'un essai est calculée, pas déclenchée.
-- ---------------------------------------------------------------------------

create function private.business_entitlements(target_business uuid)
returns table (
  plan_code text,
  source text,
  max_stores integer,
  monthly_order_limit integer,
  online_payments boolean,
  pickup_payments boolean,
  slot_capacity boolean,
  qr_code boolean,
  preorders boolean,
  statistics boolean,
  per_store_catalog boolean
)
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_plan public.subscription_plans%rowtype;
  v_sub public.subscriptions%rowtype;
  v_code text := 'starter';
  v_source text := 'starter';
begin
  if v_role = 'authenticated'
     and not private.is_member(target_business)
     and not private.is_platform_admin() then
    raise exception 'acces_refuse' using errcode = 'P0001';
  elsif v_role not in ('authenticated', 'service_role', '') then
    raise exception 'acces_refuse' using errcode = 'P0001';
  end if;

  select * into v_sub
  from public.subscriptions
  where business_id = target_business
    and status in ('trialing', 'active', 'past_due', 'incomplete', 'unpaid')
  order by created_at desc
  limit 1;

  if found then
    if v_sub.source = 'stripe' then
      select p.code into v_code from public.subscription_plans p where p.id = v_sub.plan_id;
      v_source := 'stripe';
    elsif v_sub.source = 'trial' and v_sub.status = 'trialing' and v_sub.trial_ends_at > now() then
      v_code := 'solo';
      v_source := 'trial';
    end if;
  end if;

  select * into v_plan
  from public.subscription_plans
  where code = v_code and is_active;

  if not found then
    raise exception 'offre_introuvable' using errcode = 'P0001';
  end if;

  plan_code := v_plan.code;
  source := v_source;
  max_stores := (v_plan.limits ->> 'max_stores')::integer;
  monthly_order_limit := nullif(v_plan.limits ->> 'monthly_order_limit', '')::integer;
  online_payments := coalesce((v_plan.features ->> 'online_payments')::boolean, false);
  pickup_payments := coalesce((v_plan.features ->> 'pickup_payments')::boolean, false);
  slot_capacity := coalesce((v_plan.features ->> 'slot_capacity')::boolean, false);
  qr_code := coalesce((v_plan.features ->> 'qr_code')::boolean, false);
  preorders := coalesce((v_plan.features ->> 'preorders')::boolean, false);
  statistics := coalesce((v_plan.features ->> 'statistics')::boolean, false);
  per_store_catalog := coalesce((v_plan.features ->> 'per_store_catalog')::boolean, false);
  return next;
end;
$$;

create function private.grant_trial(target_business uuid, granted_by text)
returns uuid
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_siren text;
  v_name text;
  v_plan uuid;
  v_id uuid;
  v_ends timestamptz;
begin
  if granted_by is null or granted_by !~ '^(automatic|admin:[0-9a-f-]{36})$' then
    raise exception 'granted_by_invalide' using errcode = 'P0001';
  end if;

  select siren, name into v_siren, v_name
  from public.businesses
  where id = target_business and deleted_at is null
  for update;

  if not found then
    raise exception 'entreprise_introuvable' using errcode = 'P0001';
  end if;
  if v_siren is null then
    raise exception 'siren_requis' using errcode = 'P0001';
  end if;

  v_ends := now() + interval '30 days';

  insert into private.trial_registry (
    siren, first_trial_business_id, business_name_snapshot,
    trial_started_at, trial_ends_at, trial_status, granted_by
  ) values (
    v_siren, target_business, v_name, now(), v_ends, 'active', granted_by
  )
  on conflict (siren) do nothing
  returning id into v_id;

  if v_id is null then
    raise exception 'essai_deja_accorde' using errcode = 'P0001';
  end if;

  select id into v_plan from public.subscription_plans where code = 'solo' and is_active;
  if v_plan is null then
    raise exception 'offre_introuvable' using errcode = 'P0001';
  end if;

  insert into public.subscriptions (business_id, plan_id, source, status, trial_ends_at)
  values (target_business, v_plan, 'trial', 'trialing', v_ends);

  return v_id;
end;
$$;

create function private.evaluate_trial_application(p_application uuid)
returns public.trial_decision
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_app private.trial_applications%rowtype;
  v_ip integer := 0;
  v_other integer := 0;
  v_score integer := 0;
  v_decision public.trial_decision;
  v_reason text;
begin
  if v_role not in ('service_role', '') then
    raise exception 'acces_refuse' using errcode = 'P0001';
  end if;

  select * into v_app from private.trial_applications where id = p_application for update;
  if not found then
    raise exception 'demande_introuvable' using errcode = 'P0001';
  end if;

  if exists (select 1 from private.trial_registry where siren = v_app.siren) then
    v_decision := 'refused';
    v_reason := 'siren_deja_essaye';
    v_score := 0;
  else
    select coalesce(sum(s.weight), 0) into v_ip
    from private.fraud_signals s
    join private.fraud_rules r on r.code = s.code
    where s.application_id = p_application
      and r.is_enabled
      and coalesce((r.params ->> 'ip_signal')::boolean, false);

    v_ip := least(v_ip, 15);

    select coalesce(sum(s.weight), 0) into v_other
    from private.fraud_signals s
    join private.fraud_rules r on r.code = s.code
    where s.application_id = p_application
      and r.is_enabled
      and not coalesce((r.params ->> 'ip_signal')::boolean, false)
      and r.code not in ('SIREN_ALREADY_TRIALED', 'SIRET_INACTIVE', 'SIRET_NOT_FOUND');

    v_score := v_ip + v_other;

    select t.decision into v_decision
    from private.fraud_thresholds t
    where t.min_score <= v_score
    order by t.min_score desc
    limit 1;

    if v_decision is null then
      v_decision := 'manual_review';
    end if;

    if v_decision in ('approved', 'extra_verification')
       and exists (
         select 1 from private.fraud_signals
         where application_id = p_application
           and code in ('SIRET_INACTIVE', 'SIRET_NOT_FOUND')
       ) then
      v_decision := 'manual_review';
      v_reason := 'piece_sirene';
    end if;
  end if;

  update private.trial_applications
  set score = v_score,
      decision = v_decision,
      status = v_decision,
      reason = v_reason,
      decided_at = now(),
      decided_by = 'rules'
  where id = p_application;

  insert into private.security_events (type, business_id, metadata)
  values (
    'trial_decision',
    v_app.business_id,
    jsonb_build_object('application_id', p_application, 'score', v_score, 'decision', v_decision)
  );

  return v_decision;
end;
$$;

create function private.check_rate_limit(p_key text, p_max integer, p_window interval)
returns boolean
language plpgsql
security definer
set search_path = private, pg_catalog
as $$
declare
  v_role text := coalesce(auth.role(), '');
  v_epoch numeric;
  v_start timestamptz;
  v_count integer;
begin
  if v_role not in ('service_role', '') then
    raise exception 'acces_refuse' using errcode = 'P0001';
  end if;
  if p_max < 1 or p_window <= interval '0' or p_key is null or char_length(p_key) = 0 then
    raise exception 'limite_invalide' using errcode = 'P0001';
  end if;

  v_epoch := extract(epoch from p_window);
  v_start := to_timestamp(floor(extract(epoch from clock_timestamp()) / v_epoch) * v_epoch);

  insert into private.rate_limits as limite (key, window_start, count)
  values (p_key, v_start, 1)
  on conflict (key, window_start)
  do update set count = limite.count + 1
  returning count into v_count;

  return v_count <= p_max;
end;
$$;

create function private.transition_order_status(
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

  insert into public.order_status_history (
    order_id, business_id, from_status, to_status, actor_type, actor_user_id, note
  ) values (
    target_order, v_order.business_id, v_order.status, to_status, v_actor, auth.uid(), note
  );
end;
$$;

-- Enveloppes appelables par l'API. Le schéma private n'est pas exposé.
create function public.business_entitlements(target_business uuid)
returns table (
  plan_code text,
  source text,
  max_stores integer,
  monthly_order_limit integer,
  online_payments boolean,
  pickup_payments boolean,
  slot_capacity boolean,
  qr_code boolean,
  preorders boolean,
  statistics boolean,
  per_store_catalog boolean
)
language sql
security definer
set search_path = public, pg_catalog
as $$
  select * from private.business_entitlements(target_business);
$$;

create function public.grant_trial(target_business uuid, granted_by text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_role text := coalesce(auth.role(), '');
begin
  if v_role <> 'service_role' and v_role <> '' then
    raise exception 'acces_refuse' using errcode = 'P0001';
  end if;
  return private.grant_trial(target_business, granted_by);
end;
$$;

create function public.evaluate_trial_application(p_application uuid)
returns public.trial_decision
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_role text := coalesce(auth.role(), '');
begin
  if v_role <> 'service_role' and v_role <> '' then
    raise exception 'acces_refuse' using errcode = 'P0001';
  end if;
  return private.evaluate_trial_application(p_application);
end;
$$;

create function public.check_rate_limit(p_key text, p_max integer, p_window interval)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_role text := coalesce(auth.role(), '');
begin
  if v_role <> 'service_role' and v_role <> '' then
    raise exception 'acces_refuse' using errcode = 'P0001';
  end if;
  return private.check_rate_limit(p_key, p_max, p_window);
end;
$$;

create function public.transition_order_status(
  target_order uuid,
  to_status public.order_status,
  note text default null,
  actor public.actor_type default 'merchant'
)
returns void
language sql
security definer
set search_path = public, pg_catalog
as $$
  select private.transition_order_status(target_order, to_status, note, actor);
$$;

do $$
declare
  row record;
begin
  for row in
    select table_name
    from information_schema.columns
    where table_schema = 'private' and column_name = 'updated_at'
  loop
    execute format(
      'create trigger %I before update on private.%I for each row execute function private.touch_updated_at()',
      row.table_name || '_touch',
      row.table_name
    );
  end loop;
end;
$$;
