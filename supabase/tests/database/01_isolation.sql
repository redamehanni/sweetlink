begin;

create extension if not exists pgtap with schema extensions;
set search_path to public, extensions, private, tests, pg_catalog;

select plan(27);

create schema if not exists tests;

create function tests.creer_utilisateur(p_id uuid, p_email text)
returns void
language plpgsql
set search_path = auth, public, extensions, pg_catalog
as $$
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt('motdepasse-test', extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(), now(), '', '', '', ''
  );
end;
$$;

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

create function tests.anonyme()
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
end;
$$;

create function tests.revenir()
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', '', true);
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'postgres', true);
end;
$$;

grant usage on schema tests to anon, authenticated;
grant execute on all functions in schema tests to anon, authenticated;

select tests.creer_utilisateur('11111111-1111-4111-8111-111111111111', 'a@example.test');
select tests.creer_utilisateur('22222222-2222-4222-8222-222222222222', 'b@example.test');
select tests.creer_utilisateur('33333333-3333-4333-8333-333333333333', 'staff@example.test');

insert into public.businesses (id, slug, name, siren, status, published_at) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'boulangerie-a', 'Boulangerie A', '111111111', 'onboarding', null),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'boulangerie-b', 'Boulangerie B', '222222222', 'published', now());

insert into public.business_members (business_id, user_id, role) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '33333333-3333-4333-8333-333333333333', 'staff'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '22222222-2222-4222-8222-222222222222', 'owner');

insert into public.stores (id, business_id, slug, name) values
  ('a1111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'comptoir', 'Comptoir A'),
  ('b2222222-2222-4222-8222-222222222222', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'comptoir', 'Comptoir B');

insert into public.store_hours (id, business_id, store_id, weekday, kind, opens_at, closes_at) values
  ('a3333333-3333-4333-8333-333333333333', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a1111111-1111-4111-8111-111111111111', 1, 'opening', '08:00', '12:00');

insert into public.product_categories (id, business_id, name) values
  ('a4444444-4444-4444-8444-444444444444', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Viennoiseries'),
  ('b4444444-4444-4444-8444-444444444444', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Viennoiseries');

insert into public.products (id, business_id, category_id, name, base_price_cents, status) values
  ('a5555555-5555-4555-8555-555555555555', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a4444444-4444-4444-8444-444444444444', 'Croissant A', 120, 'draft'),
  ('b5555555-5555-4555-8555-555555555555', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b4444444-4444-4444-8444-444444444444', 'Croissant B', 130, 'active');

insert into public.orders (
  id, business_id, store_id, order_number, status, payment_mode,
  customer_first_name, customer_last_name, customer_email, customer_phone,
  subtotal_cents, total_cents
) values
  ('a6666666-6666-4666-8666-666666666666', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'a1111111-1111-4111-8111-111111111111', 'A-0001', 'new', 'at_pickup', 'Ada', 'A', 'ada@example.test', '0600000001', 120, 120),
  ('b6666666-6666-4666-8666-666666666666', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'b2222222-2222-4222-8222-222222222222', 'B-0001', 'new', 'at_pickup', 'Bea', 'B', 'bea@example.test', '0600000002', 130, 130);

insert into public.storefront_themes (business_id, kind, config) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'draft', '{"themeId":"sweet_pink"}'::jsonb),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'published', '{"themeId":"sweet_pink"}'::jsonb);

select tests.devenir('11111111-1111-4111-8111-111111111111');
select is(
  (select name from public.businesses where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  'Boulangerie A',
  'A consulte sa propre entreprise'
);

select tests.devenir('22222222-2222-4222-8222-222222222222');
select is(
  (select name from public.businesses where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  'Boulangerie B',
  'B consulte sa propre entreprise'
);

select tests.devenir('11111111-1111-4111-8111-111111111111');
select is_empty(
  $$ select id from public.businesses where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' $$,
  'A ne consulte pas l''entreprise B'
);
select is_empty(
  $$ update public.businesses set name = 'Pirate' where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' returning id $$,
  'A ne modifie pas l''entreprise B'
);
select is_empty(
  $$ delete from public.products where id = 'b5555555-5555-4555-8555-555555555555' returning id $$,
  'A ne supprime pas le produit de B'
);
select throws_ok(
  $$ update public.products set business_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' where id = 'a5555555-5555-4555-8555-555555555555' $$,
  '42501',
  'business_id_immuable',
  'A ne peut pas déplacer son produit vers B'
);
select is_empty(
  $$ select id from public.orders where id = 'b6666666-6666-4666-8666-666666666666' $$,
  'A ne consulte pas la commande de B'
);
select is(
  (select status::text from public.orders where id = 'a6666666-6666-4666-8666-666666666666'),
  'new',
  'A consulte sa propre commande'
);
select lives_ok(
  $$ select public.transition_order_status('a6666666-6666-4666-8666-666666666666', 'confirmed', null, 'merchant') $$,
  'A confirme sa propre commande'
);
select throws_ok(
  $$ select public.transition_order_status('b6666666-6666-4666-8666-666666666666', 'confirmed', null, 'merchant') $$,
  'P0001',
  'acces_refuse',
  'A ne change pas le statut d''une commande de B'
);
select throws_ok(
  $$ insert into public.business_members (business_id, user_id, role) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '11111111-1111-4111-8111-111111111111', 'owner') $$,
  '42501',
  'new row violates row-level security policy for table "business_members"',
  'A ne rejoint pas l''entreprise B'
);
select throws_ok(
  $$ insert into public.platform_admins (user_id, role) values ('11111111-1111-4111-8111-111111111111', 'superadmin') $$,
  '42501',
  'permission denied for table platform_admins',
  'A ne peut pas se nommer administrateur'
);

select tests.devenir('33333333-3333-4333-8333-333333333333');
select is_empty(
  $$ update public.products set base_price_cents = 1 where id = 'a5555555-5555-4555-8555-555555555555' returning id $$,
  'le personnel ne modifie pas un prix'
);
select is_empty(
  $$ update public.store_hours set opens_at = time '09:00' where id = 'a3333333-3333-4333-8333-333333333333' returning id $$,
  'le personnel ne modifie pas les horaires'
);

select tests.anonyme();
select throws_ok(
  $$ select id from public.orders $$,
  '42501',
  'permission denied for table orders',
  'un visiteur ne lit pas les commandes'
);
select throws_ok(
  $$ select siret from public.businesses $$,
  '42501',
  'permission denied for table businesses',
  'un visiteur ne lit pas la fiche privée'
);
select is(
  (select name from public.business_public where slug = 'boulangerie-b'),
  'Boulangerie B',
  'un visiteur voit la boutique publiée'
);
select is_empty(
  $$ select slug from public.business_public where slug = 'boulangerie-a' $$,
  'un visiteur ne voit pas une boutique non publiée'
);
select is(
  (select name from public.products where id = 'b5555555-5555-4555-8555-555555555555'),
  'Croissant B',
  'un visiteur voit un produit actif'
);
select is_empty(
  $$ select id from public.products where id = 'a5555555-5555-4555-8555-555555555555' $$,
  'un visiteur ne voit pas un produit brouillon'
);
select is_empty(
  $$ select business_id from public.storefront_themes where business_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' $$,
  'un visiteur ne voit pas un thème brouillon'
);
select is(
  (select kind::text from public.storefront_themes where business_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  'published',
  'un visiteur voit le thème publié'
);
select throws_ok(
  $$ select siren from private.trial_registry $$,
  '42501',
  'permission denied for table trial_registry',
  'un visiteur ne lit pas le registre des essais'
);

select tests.revenir();
select is(
  (select name from public.businesses where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  'Boulangerie B',
  'le nom de B est resté intact'
);
select is(
  (select base_price_cents from public.products where id = 'a5555555-5555-4555-8555-555555555555'),
  120,
  'le prix de A est resté intact'
);
select throws_ok(
  $$ insert into public.product_store_availability (product_id, store_id, business_id) values ('a5555555-5555-4555-8555-555555555555', 'b2222222-2222-4222-8222-222222222222', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') $$,
  '23503',
  'insert or update on table "product_store_availability" violates foreign key constraint "product_store_availability_store_id_business_id_fkey"',
  'une disponibilité ne peut pas mélanger deux entreprises'
);
select throws_ok(
  $$ insert into public.stores (business_id, slug, name, siret) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'annexe', 'Annexe', '22222222200017') $$,
  'P0001',
  'siret_hors_siren',
  'le SIRET d''un établissement doit appartenir au SIREN de l''entreprise'
);

select * from finish();
rollback;
