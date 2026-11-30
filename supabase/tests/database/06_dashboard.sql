begin;

create extension if not exists pgtap with schema extensions;
set search_path to public, extensions, private, tests, pg_catalog;

select plan(14);

create schema if not exists tests;

create function tests.devenir(p_id uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', p_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

grant usage on schema tests to anon, authenticated;
grant execute on all functions in schema tests to anon, authenticated;

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '81111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'dashboard.a@example.test', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '82222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated', 'dashboard.b@example.test', now(), '{}', now(), now());

insert into public.businesses (id, slug, name, siren, status, published_at, contact_email, onboarding_step) values
  ('d7111111-1111-4111-8111-111111111111', 'dashboard-a', 'Entreprise A', '111111111', 'published', now(), 'a@example.test', 5),
  ('d7222222-2222-4222-8222-222222222222', 'dashboard-b', 'Entreprise B', '222222222', 'published', now(), 'b@example.test', 5);

insert into public.business_members (business_id, user_id, role) values
  ('d7111111-1111-4111-8111-111111111111', '81111111-1111-4111-8111-111111111111', 'owner'),
  ('d7222222-2222-4222-8222-222222222222', '82222222-2222-4222-8222-222222222222', 'owner');

insert into public.stores (id, business_id, slug, name, slot_duration_min, lead_time_min, max_days_ahead) values
  ('e7111111-1111-4111-8111-111111111111', 'd7111111-1111-4111-8111-111111111111', 'principal', 'Entreprise A', 30, 0, 14),
  ('e7222222-2222-4222-8222-222222222222', 'd7222222-2222-4222-8222-222222222222', 'principal', 'Entreprise B', 30, 0, 14);

insert into public.orders (
  id, business_id, store_id, order_number, status, payment_mode, payment_status,
  customer_first_name, customer_last_name, customer_email, customer_phone,
  subtotal_cents, total_cents
) values (
  'c7111111-1111-4111-8111-111111111111', 'd7111111-1111-4111-8111-111111111111', 'e7111111-1111-4111-8111-111111111111',
  'AAA-0001', 'new', 'at_pickup', 'unpaid',
  'Lucie', 'Fictive', 'lucie.fictive@example.test', '+33612345678',
  250, 250
);

insert into public.order_items (business_id, order_id, product_name, quantity, unit_price_cents, line_total_cents) values
  ('d7111111-1111-4111-8111-111111111111', 'c7111111-1111-4111-8111-111111111111', 'Tradition', 1, 250, 250);

select tests.devenir('81111111-1111-4111-8111-111111111111');
select is(
  (select count(*)::integer from public.orders),
  1,
  'le commerçant A voit sa commande'
);
select is(
  (select count(*)::integer from public.order_items),
  1,
  'le commerçant A voit la ligne de sa commande'
);

select tests.devenir('82222222-2222-4222-8222-222222222222');
select is(
  (select count(*)::integer from public.orders),
  0,
  'le commerçant B ne voit aucune commande de A'
);
select is(
  (select count(*)::integer from public.order_items),
  0,
  'le commerçant B ne voit aucune ligne de A'
);
select throws_ok(
  $$ select public.transition_order_status('c7111111-1111-4111-8111-111111111111', 'confirmed', null, 'merchant') $$,
  'P0001', 'acces_refuse',
  'le commerçant B ne change pas le statut d''une commande de A'
);

select tests.devenir('81111111-1111-4111-8111-111111111111');
select throws_ok(
  $$ select public.transition_order_status('c7111111-1111-4111-8111-111111111111', 'ready', null, 'merchant') $$,
  'P0001', 'transition_interdite',
  'une commande nouvelle ne passe pas directement à prête'
);
select throws_ok(
  $$ select public.transition_order_status('c7111111-1111-4111-8111-111111111111', 'refunded', null, 'stripe') $$,
  'P0001', 'transition_interdite',
  'un commerçant ne peut pas forcer un remboursement'
);
select lives_ok(
  $$ select public.transition_order_status('c7111111-1111-4111-8111-111111111111', 'cancelled', 'Refus comptoir', 'merchant') $$,
  'le commerçant A annule sa commande'
);
select results_eq(
  $$ select status::text, payment_status::text from public.orders where id = 'c7111111-1111-4111-8111-111111111111' $$,
  $$ values ('cancelled', 'unpaid') $$,
  'l''annulation ne marque pas la commande comme remboursée'
);
select throws_ok(
  $$ update public.orders set status = 'ready' where id = 'c7111111-1111-4111-8111-111111111111' $$,
  '42501', 'permission denied for table orders',
  'le commerçant n''a pas le droit de réécrire une commande'
);
select is(
  (select status::text from public.orders where id = 'c7111111-1111-4111-8111-111111111111'),
  'cancelled',
  'la mise à jour directe ne change pas le statut'
);

reset role;
select ok(
  (select relrowsecurity from pg_class where oid = 'public.orders'::regclass),
  'la politique de lecture des commandes reste active'
);
select is(
  (select relreplident::text from pg_class where oid = 'public.orders'::regclass),
  'f',
  'les commandes ont une identité de réplication complète'
);
select ok(
  exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ),
  'les commandes sont publiées pour le temps réel'
);

select * from finish();
rollback;
