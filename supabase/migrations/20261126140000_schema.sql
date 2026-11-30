-- Sweet Link — schéma public.
-- Identifiants uuid, montants en centimes, horodatages timestamptz.
-- Le SIREN et le SIRET sont des textes contraints : le type char ajoute des espaces
-- et casserait les comparaisons.

create extension if not exists citext with schema extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;
revoke all on schema private from public;

comment on schema private is
  'Fonctions et données inaccessibles à l''API. Aucune policy n''ouvre ces tables aux commerçants.';

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.business_status as enum ('onboarding', 'published', 'suspended', 'closed');
create type public.member_role as enum ('owner', 'manager', 'staff');
create type public.platform_role as enum ('superadmin', 'support', 'fraud_reviewer');
create type public.hours_kind as enum ('opening', 'pickup');
create type public.exception_kind as enum ('closed', 'custom_hours');
create type public.category_kind as enum ('standard', 'limited_edition', 'special_orders');
create type public.product_status as enum ('draft', 'active', 'inactive', 'archived');
create type public.image_mode as enum ('auto', 'illustration', 'photo');
create type public.allergen as enum (
  'gluten', 'crustaces', 'oeufs', 'poissons', 'arachides', 'soja', 'lait',
  'fruits_a_coque', 'celeri', 'moutarde', 'sesame', 'sulfites', 'lupin', 'mollusques'
);
create type public.option_type as enum ('single', 'multiple', 'text');
create type public.order_status as enum (
  'pending_payment', 'new', 'confirmed', 'preparing', 'ready', 'picked_up', 'cancelled', 'refunded'
);
create type public.payment_mode as enum ('online', 'at_pickup');
create type public.payment_state as enum (
  'unpaid', 'pending', 'paid', 'failed', 'refunded', 'partially_refunded'
);
create type public.actor_type as enum ('merchant', 'customer', 'system', 'stripe', 'admin');
create type public.payment_kind as enum ('full', 'deposit');
create type public.payment_record_status as enum (
  'pending', 'succeeded', 'failed', 'cancelled', 'refunded', 'partially_refunded'
);
create type public.billing_interval as enum ('month', 'year');
create type public.subscription_source as enum ('trial', 'stripe');
create type public.subscription_status as enum (
  'trialing', 'active', 'past_due', 'canceled', 'incomplete', 'unpaid', 'expired'
);
create type public.deposit_type as enum ('none', 'percent', 'fixed');
create type public.campaign_status as enum ('draft', 'published', 'archived');
create type public.theme_kind as enum ('draft', 'published');
create type public.notification_recipient as enum ('customer', 'merchant', 'admin');
create type public.notification_channel as enum ('email', 'sms', 'push');
create type public.notification_status as enum ('pending', 'sending', 'sent', 'failed', 'skipped');
create type public.ticket_status as enum ('open', 'pending', 'closed');
create type public.trial_status as enum ('active', 'expired', 'converted', 'revoked');
create type public.trial_decision as enum (
  'pending', 'approved', 'extra_verification', 'manual_review', 'refused'
);

-- ---------------------------------------------------------------------------
-- Fonctions de trigger
-- ---------------------------------------------------------------------------

create function private.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

create function private.reject_business_id_change()
returns trigger
language plpgsql
as $$
begin
  if new.business_id is distinct from old.business_id then
    raise exception 'business_id_immuable' using errcode = '42501';
  end if;
  return new;
end;
$$;

create function private.reject_member_identity_change()
returns trigger
language plpgsql
as $$
begin
  if new.business_id is distinct from old.business_id
     or new.user_id is distinct from old.user_id then
    raise exception 'identite_membre_immuable' using errcode = '42501';
  end if;
  return new;
end;
$$;

create function private.enforce_reserved_slug()
returns trigger
language plpgsql
set search_path = public, extensions, pg_catalog
as $$
begin
  if exists (select 1 from public.reserved_slugs where slug = new.slug) then
    raise exception 'slug_reserve' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create function private.enforce_store_siren()
returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
declare
  v_siren text;
begin
  if new.siret is null then
    return new;
  end if;

  select siren into v_siren from public.businesses where id = new.business_id;
  if v_siren is null or left(new.siret, 9) is distinct from v_siren then
    raise exception 'siret_hors_siren' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Identité
-- ---------------------------------------------------------------------------

create table public.reserved_slugs (
  slug extensions.citext primary key
);

insert into public.reserved_slugs (slug) values
  ('app'), ('admin'), ('api'), ('demo'), ('tarifs'), ('legal'),
  ('connexion'), ('inscription'), ('onboarding'), ('auth'), ('aide'),
  ('blog'), ('fondations'), ('partager'), ('compte'), ('support'),
  ('sitemap'), ('robots'), ('assets'), ('illustrations'), ('supabase'),
  ('www'), ('mail'), ('static'), ('status'), ('dashboard'), ('login'),
  ('signup'), ('pricing'), ('faq'), ('contact');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  slug extensions.citext not null unique,
  name text not null,
  legal_name text,
  description text not null default '',
  logo_path text,
  cover_path text,
  siret text,
  siren text,
  siret_verified_at timestamptz,
  address_line text,
  postal_code text,
  city text,
  phone text,
  contact_email extensions.citext,
  instagram_handle text,
  website_url text,
  status public.business_status not null default 'onboarding',
  onboarding_step smallint not null default 1,
  published_at timestamptz,
  online_payment_enabled boolean not null default false,
  pickup_payment_enabled boolean not null default true,
  auto_confirm_orders boolean not null default false,
  order_terms text,
  timezone text not null default 'Europe/Paris',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint businesses_slug_format check (slug::text ~ '^[a-z0-9](-?[a-z0-9])*$' and char_length(slug::text) between 3 and 48),
  constraint businesses_name_non_vide check (char_length(btrim(name)) > 0),
  constraint businesses_siret_format check (siret is null or siret ~ '^[0-9]{14}$'),
  constraint businesses_siren_format check (siren is null or siren ~ '^[0-9]{9}$'),
  constraint businesses_siret_siren check (siret is null or siren is null or left(siret, 9) = siren),
  constraint businesses_onboarding_step check (onboarding_step between 1 and 5),
  constraint businesses_postal_code check (postal_code is null or postal_code ~ '^[0-9]{5}$'),
  constraint businesses_instagram check (instagram_handle is null or instagram_handle ~ '^[A-Za-z0-9._]{1,30}$'),
  constraint businesses_website check (website_url is null or website_url ~ '^https://')
);

create trigger businesses_reserved_slug
  before insert or update of slug on public.businesses
  for each row execute function private.enforce_reserved_slug();

comment on table public.businesses is
  'Entreprise cliente. Le compteur de commandes est dans private.order_counters pour ne pas l''exposer.';

create table public.business_members (
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (business_id, user_id)
);

create index business_members_user_id_idx on public.business_members (user_id);

create trigger business_members_identity
  before update on public.business_members
  for each row execute function private.reject_member_identity_change();

create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.platform_role not null,
  created_at timestamptz not null default now()
);

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Établissements
-- ---------------------------------------------------------------------------

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete restrict,
  slug extensions.citext not null,
  name text not null,
  address_line text,
  postal_code text,
  city text,
  country text not null default 'FR',
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  phone text,
  is_active boolean not null default true,
  position integer not null default 0,
  siret text,
  slot_duration_min smallint not null default 15,
  slot_capacity smallint,
  lead_time_min integer not null default 30,
  max_days_ahead smallint not null default 7,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, slug),
  unique (id, business_id),
  constraint stores_slug_format check (slug::text ~ '^[a-z0-9](-?[a-z0-9])*$' and char_length(slug::text) between 1 and 48),
  constraint stores_siret_format check (siret is null or siret ~ '^[0-9]{14}$'),
  constraint stores_postal_code check (postal_code is null or postal_code ~ '^[0-9]{5}$'),
  constraint stores_slot_duration check (slot_duration_min between 5 and 120),
  constraint stores_slot_capacity check (slot_capacity is null or slot_capacity > 0),
  constraint stores_lead_time check (lead_time_min >= 0),
  constraint stores_horizon check (max_days_ahead between 1 and 60)
);

create trigger stores_siren
  before insert or update of siret, business_id on public.stores
  for each row execute function private.enforce_store_siren();

create table public.store_hours (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  store_id uuid not null,
  weekday smallint not null,
  kind public.hours_kind not null,
  opens_at time not null,
  closes_at time not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (store_id, business_id) references public.stores (id, business_id) on delete cascade,
  constraint store_hours_weekday check (weekday between 1 and 7),
  constraint store_hours_range check (closes_at > opens_at)
);

create table public.pickup_exceptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  store_id uuid not null,
  date date not null,
  kind public.exception_kind not null,
  opens_at time,
  closes_at time,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (store_id, business_id) references public.stores (id, business_id) on delete cascade,
  constraint pickup_exceptions_shape check (
    (kind = 'closed' and opens_at is null and closes_at is null)
    or (kind = 'custom_hours' and opens_at is not null and closes_at is not null and closes_at > opens_at)
  )
);

create unique index pickup_exceptions_closed_day
  on public.pickup_exceptions (store_id, date)
  where kind = 'closed';

create unique index pickup_exceptions_custom_range
  on public.pickup_exceptions (store_id, date, opens_at)
  where kind = 'custom_hours';

create table public.pickup_slots (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  store_id uuid not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity smallint not null,
  booked smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, starts_at),
  unique (id, store_id),
  foreign key (store_id, business_id) references public.stores (id, business_id) on delete cascade,
  constraint pickup_slots_range check (ends_at > starts_at),
  constraint pickup_slots_capacity check (capacity > 0),
  constraint pickup_slots_booked check (booked >= 0 and booked <= capacity)
);

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------

create table public.catalog_template_categories (
  key text primary key,
  name text not null,
  position integer not null default 0,
  illustration_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.catalog_template_products (
  key text primary key,
  category_key text not null references public.catalog_template_categories (key),
  name text not null,
  description text not null default '',
  demo_price_cents integer not null,
  illustration_id text,
  allergens public.allergen[] not null default '{}',
  options_template jsonb not null default '[]'::jsonb,
  is_customizable boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint catalog_template_price check (demo_price_cents >= 0)
);

comment on column public.catalog_template_products.demo_price_cents is
  'Prix fictif de démonstration. Ce n''est jamais le tarif du commerçant.';

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete restrict,
  name text not null,
  position integer not null default 0,
  kind public.category_kind not null default 'standard',
  is_visible boolean not null default true,
  illustration_id text,
  template_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, business_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  category_id uuid not null,
  name text not null,
  description text not null default '',
  base_price_cents integer not null,
  status public.product_status not null default 'draft',
  needs_review boolean not null default false,
  template_key text,
  illustration_id text,
  image_mode public.image_mode not null default 'auto',
  allergens public.allergen[] not null default '{}',
  allergen_note text,
  max_per_order smallint,
  is_featured boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, business_id),
  foreign key (category_id, business_id) references public.product_categories (id, business_id),
  constraint products_price check (base_price_cents >= 0),
  constraint products_review check (status <> 'active' or needs_review = false),
  constraint products_max_per_order check (max_per_order is null or max_per_order > 0)
);

create index products_business_status_idx on public.products (business_id, status);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  product_id uuid not null,
  storage_path text not null,
  width integer,
  height integer,
  alt text,
  position integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (product_id, business_id) references public.products (id, business_id) on delete cascade
);

create unique index product_images_one_primary
  on public.product_images (product_id)
  where is_primary;

create table public.product_options (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  product_id uuid not null,
  name text not null,
  option_type public.option_type not null,
  is_required boolean not null default false,
  min_select smallint,
  max_select smallint,
  max_length integer,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, business_id),
  foreign key (product_id, business_id) references public.products (id, business_id) on delete cascade
);

create table public.product_option_values (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  option_id uuid not null,
  label text not null,
  price_delta_cents integer not null default 0,
  is_available boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (option_id, business_id) references public.product_options (id, business_id) on delete cascade
);

create table public.product_store_availability (
  product_id uuid not null,
  store_id uuid not null,
  business_id uuid not null,
  is_available boolean not null default true,
  price_override_cents integer,
  daily_quota smallint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (product_id, store_id),
  foreign key (product_id, business_id) references public.products (id, business_id) on delete cascade,
  foreign key (store_id, business_id) references public.stores (id, business_id) on delete cascade,
  constraint availability_price check (price_override_cents is null or price_override_cents >= 0),
  constraint availability_quota check (daily_quota is null or daily_quota > 0)
);

create table public.product_daily_usage (
  product_id uuid not null,
  store_id uuid not null,
  business_id uuid not null,
  pickup_date date not null,
  reserved smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (product_id, store_id, pickup_date),
  foreign key (product_id, business_id) references public.products (id, business_id) on delete cascade,
  foreign key (store_id, business_id) references public.stores (id, business_id) on delete cascade,
  constraint daily_usage_reserved check (reserved >= 0)
);

-- ---------------------------------------------------------------------------
-- Commandes
-- ---------------------------------------------------------------------------

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  store_id uuid not null,
  order_number text not null,
  public_token uuid not null default gen_random_uuid() unique,
  idempotency_key uuid,
  status public.order_status not null default 'pending_payment',
  payment_mode public.payment_mode not null,
  payment_status public.payment_state not null default 'unpaid',
  customer_first_name text not null,
  customer_last_name text not null,
  customer_email extensions.citext not null,
  customer_phone text not null,
  customer_comment text,
  pickup_slot_id uuid,
  pickup_starts_at timestamptz,
  pickup_ends_at timestamptz,
  preorder_campaign_id uuid,
  subtotal_cents integer not null,
  deposit_cents integer not null default 0,
  total_cents integer not null,
  currency text not null default 'EUR',
  terms_version text,
  terms_accepted_at timestamptz,
  expires_at timestamptz,
  anonymized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, order_number),
  unique (business_id, idempotency_key),
  unique (id, business_id),
  foreign key (store_id, business_id) references public.stores (id, business_id),
  foreign key (pickup_slot_id, store_id) references public.pickup_slots (id, store_id),
  constraint orders_amounts check (
    subtotal_cents >= 0 and deposit_cents >= 0 and total_cents >= 0 and deposit_cents <= total_cents
  ),
  constraint orders_currency check (currency = 'EUR'),
  constraint orders_pickup_range check (
    pickup_starts_at is null or (pickup_ends_at is not null and pickup_ends_at > pickup_starts_at)
  )
);

create index orders_business_pickup_idx on public.orders (business_id, pickup_starts_at);
create index orders_business_status_pickup_idx on public.orders (business_id, status, pickup_starts_at);
create index orders_business_created_idx on public.orders (business_id, created_at);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  business_id uuid not null,
  product_id uuid,
  preorder_item_id uuid,
  product_name text not null,
  unit_price_cents integer not null,
  quantity smallint not null,
  options jsonb not null default '[]'::jsonb,
  line_total_cents integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (order_id, business_id) references public.orders (id, business_id) on delete cascade,
  foreign key (product_id, business_id) references public.products (id, business_id),
  constraint order_items_quantity check (quantity between 1 and 99),
  constraint order_items_amounts check (unit_price_cents >= 0 and line_total_cents >= 0)
);

create index order_items_order_idx on public.order_items (order_id);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null,
  business_id uuid not null,
  from_status public.order_status,
  to_status public.order_status not null,
  actor_type public.actor_type not null,
  actor_user_id uuid,
  note text,
  created_at timestamptz not null default now(),
  foreign key (order_id, business_id) references public.orders (id, business_id) on delete cascade
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  order_id uuid not null,
  stripe_account_id text,
  checkout_session_id text unique,
  payment_intent_id text unique,
  kind public.payment_kind not null,
  amount_cents integer not null,
  refunded_cents integer not null default 0,
  status public.payment_record_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (order_id, business_id) references public.orders (id, business_id),
  constraint payments_amounts check (amount_cents >= 0 and refunded_cents >= 0 and refunded_cents <= amount_cents)
);

create table public.stripe_events (
  id text primary key,
  type text not null,
  account text,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error text
);

create table public.stripe_accounts (
  business_id uuid primary key references public.businesses (id) on delete restrict,
  account_id text not null unique,
  charges_enabled boolean not null default false,
  payouts_enabled boolean not null default false,
  details_submitted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Abonnements
-- ---------------------------------------------------------------------------

create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text not null default '',
  position integer not null default 0,
  is_public boolean not null default true,
  is_active boolean not null default true,
  monthly_price_cents integer not null,
  yearly_price_cents integer not null,
  stripe_product_id text,
  stripe_monthly_price_id text,
  stripe_yearly_price_id text,
  limits jsonb not null,
  features jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscription_plans_code check (code ~ '^[a-z0-9_]+$'),
  constraint subscription_plans_prices check (monthly_price_cents >= 0 and yearly_price_cents >= 0)
);

create table public.billing_customers (
  business_id uuid primary key references public.businesses (id) on delete restrict,
  stripe_customer_id text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete restrict,
  plan_id uuid not null references public.subscription_plans (id),
  interval public.billing_interval,
  source public.subscription_source not null,
  status public.subscription_status not null,
  stripe_subscription_id text unique,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscriptions_source_shape check (
    (source = 'trial' and stripe_subscription_id is null and interval is null and trial_ends_at is not null)
    or (source = 'stripe' and stripe_subscription_id is not null and interval is not null)
  )
);

create unique index subscriptions_one_live_per_business
  on public.subscriptions (business_id)
  where status in ('trialing', 'active', 'past_due', 'incomplete', 'unpaid');

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete restrict,
  stripe_invoice_id text not null unique,
  amount_cents integer not null,
  status text not null,
  hosted_url text,
  pdf_url text,
  issued_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_amount check (amount_cents >= 0),
  constraint invoices_status check (status in ('draft', 'open', 'paid', 'void', 'uncollectible'))
);

-- ---------------------------------------------------------------------------
-- Précommandes, apparence, support
-- ---------------------------------------------------------------------------

create table public.preorder_campaigns (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete restrict,
  name text not null,
  slug extensions.citext not null,
  description text not null default '',
  illustration_id text,
  cover_path text,
  order_opens_at timestamptz not null,
  order_closes_at timestamptz not null,
  pickup_starts_on date not null,
  pickup_ends_on date not null,
  deposit_type public.deposit_type not null default 'none',
  deposit_value integer not null default 0,
  status public.campaign_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, slug),
  unique (id, business_id),
  constraint preorder_window check (order_closes_at > order_opens_at and pickup_ends_on >= pickup_starts_on),
  constraint preorder_deposit check (
    (deposit_type = 'none' and deposit_value = 0)
    or (deposit_type = 'percent' and deposit_value between 1 and 100)
    or (deposit_type = 'fixed' and deposit_value > 0)
  )
);

alter table public.orders
  add constraint orders_preorder_fk
  foreign key (preorder_campaign_id, business_id)
  references public.preorder_campaigns (id, business_id);

create table public.preorder_campaign_stores (
  campaign_id uuid not null,
  store_id uuid not null,
  business_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (campaign_id, store_id),
  foreign key (campaign_id, business_id) references public.preorder_campaigns (id, business_id) on delete cascade,
  foreign key (store_id, business_id) references public.stores (id, business_id) on delete cascade
);

create table public.preorder_items (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null,
  business_id uuid not null,
  product_id uuid not null,
  price_cents integer not null,
  quantity_limit integer,
  quantity_reserved integer not null default 0,
  max_per_order smallint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, business_id),
  foreign key (campaign_id, business_id) references public.preorder_campaigns (id, business_id) on delete cascade,
  foreign key (product_id, business_id) references public.products (id, business_id),
  constraint preorder_items_price check (price_cents >= 0),
  constraint preorder_items_reserved check (
    quantity_reserved >= 0
    and (quantity_limit is null or quantity_reserved <= quantity_limit)
  ),
  constraint preorder_items_max check (max_per_order is null or max_per_order > 0)
);

alter table public.order_items
  add constraint order_items_preorder_fk
  foreign key (preorder_item_id, business_id)
  references public.preorder_items (id, business_id);

create table public.storefront_themes (
  business_id uuid not null references public.businesses (id) on delete cascade,
  kind public.theme_kind not null,
  config jsonb not null,
  schema_version smallint not null default 1,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  primary key (business_id, kind)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses (id) on delete cascade,
  order_id uuid,
  recipient_type public.notification_recipient not null,
  channel public.notification_channel not null,
  to_address text not null,
  template text not null,
  payload jsonb not null default '{}'::jsonb,
  status public.notification_status not null default 'pending',
  attempts integer not null default 0,
  last_error text,
  send_after timestamptz not null default now(),
  sent_at timestamptz,
  provider_message_id text,
  dedupe_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notifications_attempts check (attempts >= 0)
);

create unique index notifications_dedupe_idx
  on public.notifications (dedupe_key)
  where dedupe_key is not null;

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses (id) on delete set null,
  actor_user_id uuid,
  actor_type public.actor_type not null,
  action text not null,
  entity text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  ip inet,
  created_at timestamptz not null default now()
);

create index audit_logs_business_idx on public.audit_logs (business_id, created_at);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  opened_by uuid not null references auth.users (id),
  subject text not null,
  status public.ticket_status not null default 'open',
  priority text not null default 'normal',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint support_tickets_priority check (priority in ('low', 'normal', 'high'))
);

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  author_user_id uuid not null references auth.users (id),
  body text not null,
  created_at timestamptz not null default now(),
  constraint support_messages_body check (char_length(btrim(body)) > 0)
);

create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  severity text not null,
  status text not null default 'open',
  started_at timestamptz not null default now(),
  resolved_at timestamptz,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint incidents_severity check (severity in ('low', 'medium', 'high', 'critical')),
  constraint incidents_status check (status in ('open', 'monitoring', 'resolved'))
);

-- Projection publique : la RLS ne masque pas les colonnes.
create view public.business_public
with (security_invoker = false) as
select
  id,
  slug,
  name,
  description,
  logo_path,
  cover_path,
  phone,
  instagram_handle,
  website_url,
  address_line,
  postal_code,
  city,
  timezone,
  status,
  published_at,
  online_payment_enabled,
  pickup_payment_enabled,
  order_terms
from public.businesses
where status = 'published' and deleted_at is null;

comment on view public.business_public is
  'Colonnes publiables d''une boutique. Le SIRET, le SIREN et le courriel de contact n''y figurent pas.';

-- Verrou du business_id sur toutes les tables métier qui le portent.
do $$
declare
  table_name text;
begin
  for table_name in
    select c.table_name
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.column_name = 'business_id'
      and c.table_name <> 'business_members'
  loop
    execute format(
      'create trigger %I before update of business_id on public.%I for each row execute function private.reject_business_id_change()',
      table_name || '_business_id',
      table_name
    );
  end loop;
end;
$$;

do $$
declare
  row record;
begin
  for row in
    select table_schema, table_name
    from information_schema.columns
    where column_name = 'updated_at'
      and table_schema = 'public'
  loop
    execute format(
      'create trigger %I before update on %I.%I for each row execute function private.touch_updated_at()',
      row.table_name || '_touch',
      row.table_schema,
      row.table_name
    );
  end loop;
end;
$$;
