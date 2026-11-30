begin;

create extension if not exists pgtap with schema extensions;
set search_path to public, extensions, private, tests, pg_catalog;

select plan(20);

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

grant usage on schema tests to anon, authenticated;
grant execute on all functions in schema tests to anon, authenticated;

select ok(
  (select count(*) from public.catalog_template_categories) >= 7
  and (select count(*) from public.catalog_template_products) >= 20,
  'la bibliothèque de catalogue est remplie'
);
select ok(
  not has_function_privilege('anon', 'public.import_catalog_template(uuid)', 'execute')
  and has_function_privilege('authenticated', 'public.import_catalog_template(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.avancer_onboarding(uuid)', 'execute'),
  'l''import et l''étape d''onboarding ne sont pas ouverts aux visiteurs'
);

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '61111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'catalogue.owner@example.test', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '62222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated', 'catalogue.autre@example.test', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '63333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated', 'catalogue.staff@example.test', now(), '{}', now(), now());

insert into public.businesses (id, slug, name, siren, status) values
  ('c1111111-1111-4111-8111-111111111111', 'catalogue-test', 'Catalogue Test', '333333333', 'onboarding'),
  ('c2222222-2222-4222-8222-222222222222', 'catalogue-autre', 'Catalogue Autre', '444444444', 'onboarding');

insert into public.business_members (business_id, user_id, role) values
  ('c1111111-1111-4111-8111-111111111111', '61111111-1111-4111-8111-111111111111', 'owner'),
  ('c1111111-1111-4111-8111-111111111111', '63333333-3333-4333-8333-333333333333', 'staff'),
  ('c2222222-2222-4222-8222-222222222222', '62222222-2222-4222-8222-222222222222', 'owner');

select tests.devenir('63333333-3333-4333-8333-333333333333');
select throws_ok(
  $$ select * from public.import_catalog_template('c1111111-1111-4111-8111-111111111111') $$,
  '42501',
  'acces_refuse',
  'un employé ne peut pas importer le catalogue'
);

select tests.devenir('61111111-1111-4111-8111-111111111111');
select is(
  (select produits_ajoutes from public.import_catalog_template('c1111111-1111-4111-8111-111111111111')),
  (select count(*)::integer from public.catalog_template_products),
  'tous les produits types sont copiés'
);
select is(
  (select categories_ajoutees from public.import_catalog_template('c1111111-1111-4111-8111-111111111111')),
  0,
  'un second import n''ajoute aucune catégorie'
);
select is(
  (select count(*)::integer from public.products where business_id = 'c1111111-1111-4111-8111-111111111111' and status = 'draft' and needs_review),
  (select count(*)::integer from public.catalog_template_products),
  'les produits importés restent en brouillon, prix à confirmer'
);
select is(
  (select base_price_cents from public.products where business_id = 'c1111111-1111-4111-8111-111111111111' and template_key = 'baguette'),
  130,
  'le prix d''exemple est recopié, visible, mais pas publié'
);
select is(
  (select kind::text from public.product_categories where business_id = 'c1111111-1111-4111-8111-111111111111' and template_key = 'commandes'),
  'special_orders',
  'les commandes spéciales gardent leur type'
);
select is(
  (select count(*)::integer from public.product_option_values v
    join public.product_options o on o.id = v.option_id
    join public.products p on p.id = o.product_id
    where p.business_id = 'c1111111-1111-4111-8111-111111111111' and p.template_key = 'baguette'),
  2,
  'les choix de cuisson sont copiés'
);
select is(
  (select o.option_type::text from public.product_options o
    join public.products p on p.id = o.product_id
    where p.business_id = 'c1111111-1111-4111-8111-111111111111' and p.template_key = 'gateau_anniversaire'),
  'text',
  'le message du gâteau est une option texte'
);

select throws_ok(
  $$ update public.products set status = 'active'
     where business_id = 'c1111111-1111-4111-8111-111111111111' and template_key = 'baguette' $$,
  '23514',
  'new row for relation "products" violates check constraint "products_review"',
  'un prix d''exemple ne peut pas être mis en ligne'
);

update public.products
set needs_review = false, base_price_cents = 145, status = 'active'
where business_id = 'c1111111-1111-4111-8111-111111111111' and template_key = 'croissant';

select is(
  (select status::text from public.products where business_id = 'c1111111-1111-4111-8111-111111111111' and template_key = 'croissant'),
  'active',
  'un prix confirmé peut être publié'
);

select tests.devenir('62222222-2222-4222-8222-222222222222');
select is_empty(
  $$ select id from public.products where business_id = 'c1111111-1111-4111-8111-111111111111' $$,
  'une autre boutique ne voit pas ce catalogue'
);

select tests.anonyme();
select is_empty(
  $$ select id from public.products where business_id = 'c1111111-1111-4111-8111-111111111111' and template_key = 'baguette' $$,
  'un visiteur ne voit pas un brouillon'
);

set role postgres;
update public.businesses
set status = 'published', published_at = now()
where id = 'c1111111-1111-4111-8111-111111111111';

select tests.anonyme();
select is(
  (select count(*)::integer from public.products where business_id = 'c1111111-1111-4111-8111-111111111111'),
  1,
  'un visiteur ne voit que le produit en ligne d''une boutique publiée'
);

set role postgres;
select throws_ok(
  $$ insert into public.product_images (business_id, product_id, storage_path)
     values (
       'c1111111-1111-4111-8111-111111111111',
       (select id from public.products where business_id = 'c1111111-1111-4111-8111-111111111111' and template_key = 'baguette'),
       'businesses/c2222222-2222-4222-8222-222222222222/logo/volee.jpg'
     ) $$,
  '23514',
  'new row for relation "product_images" violates check constraint "product_images_chemin"',
  'une photo ne peut pas pointer vers le dossier d''une autre boutique'
);
select throws_ok(
  $$ update public.businesses
     set logo_path = 'businesses/c2222222-2222-4222-8222-222222222222/logo/volee.jpg'
     where id = 'c1111111-1111-4111-8111-111111111111' $$,
  '23514',
  'new row for relation "businesses" violates check constraint "businesses_logo_chemin"',
  'un logo ne peut pas pointer vers le dossier d''une autre boutique'
);

select tests.devenir('63333333-3333-4333-8333-333333333333');
select throws_ok(
  $$ select public.avancer_onboarding('c1111111-1111-4111-8111-111111111111') $$,
  '42501',
  'acces_refuse',
  'un employé ne fait pas avancer l''onboarding'
);

select tests.devenir('61111111-1111-4111-8111-111111111111');
select lives_ok(
  $$ select public.avancer_onboarding('c1111111-1111-4111-8111-111111111111') $$,
  'le propriétaire termine l''étape catalogue'
);
select is(
  (select onboarding_step from public.businesses where id = 'c1111111-1111-4111-8111-111111111111'),
  4::smallint,
  'l''étape catalogue est marquée traitée'
);

select * from finish();
rollback;
