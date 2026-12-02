begin;

create extension if not exists pgtap with schema extensions;
set search_path to public, extensions, private, tests, pg_catalog;

select plan(61);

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

create function tests.serveur()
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

create function tests.creneau(p_jours integer, p_heure time)
returns timestamptz
language sql
stable
as $$
  select ((((now() at time zone 'Europe/Paris')::date + p_jours) + p_heure) at time zone 'Europe/Paris');
$$;

-- Campagne de l'entreprise A par défaut : ouverte, retrait demain de 8 h à 12 h.
create function tests.campagne(p_intent text, p_nom text, p_articles jsonb, p_extra jsonb default '{}'::jsonb)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'business_id', 'd8111111-1111-4111-8111-111111111111',
    'store_id', 'e8111111-1111-4111-8111-111111111111',
    'intent', p_intent,
    'nom', p_nom,
    'slug', p_nom,
    'description', '',
    'debut', now() - interval '1 hour',
    'fin', now() + interval '2 days',
    'retrait_debut', tests.creneau(1, '08:00'),
    'retrait_fin', tests.creneau(1, '12:00'),
    'articles', p_articles
  ) || p_extra;
$$;

create function tests.article(p_produit uuid, p_prix integer, p_extra jsonb default '{}'::jsonb)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object('produit', p_produit, 'prix', p_prix) || p_extra;
$$;

create function tests.commande(
  p_cle uuid, p_creneau timestamptz, p_lignes jsonb, p_telephone text, p_campagne uuid default null,
  p_business uuid default 'd8111111-1111-4111-8111-111111111111',
  p_store uuid default 'e8111111-1111-4111-8111-111111111111'
)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'business_id', p_business,
    'store_id', p_store,
    'cle', p_cle,
    'creneau', p_creneau,
    'conditions_acceptees', true,
    'client', jsonb_build_object(
      'prenom', 'Lucie', 'nom', 'Fictive', 'email', 'lucie.fictive@example.test', 'telephone', p_telephone
    ),
    'lignes', p_lignes
  ) || case when p_campagne is null then '{}'::jsonb else jsonb_build_object('campagne', p_campagne) end;
$$;

create function tests.ligne(p_produit uuid, p_quantite integer, p_options jsonb default '[]'::jsonb)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object('produit', p_produit, 'quantite', p_quantite, 'options', p_options, 'prix_unitaire_cents', 1);
$$;

grant usage on schema tests to anon, authenticated;
grant execute on all functions in schema tests to anon, authenticated;

create temporary table ids (nom text primary key, id uuid not null);
create temporary table cmds (nom text primary key, id uuid not null);
grant all on ids, cmds to anon, authenticated;

-- Jeu de données fictif ----------------------------------------------------

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '91111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'campagne.a@example.test', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '92222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated', 'campagne.b@example.test', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '93333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated', 'campagne.staff@example.test', now(), '{}', now(), now());

insert into public.businesses (id, slug, name, siren, status, published_at, contact_email, onboarding_step) values
  ('d8111111-1111-4111-8111-111111111111', 'campagne-a', 'Campagne A', '111111118', 'published', now(), null, 5),
  ('d8222222-2222-4222-8222-222222222222', 'campagne-b', 'Campagne B', '222222226', 'published', now(), null, 5);

insert into public.business_members (business_id, user_id, role) values
  ('d8111111-1111-4111-8111-111111111111', '91111111-1111-4111-8111-111111111111', 'owner'),
  ('d8111111-1111-4111-8111-111111111111', '93333333-3333-4333-8333-333333333333', 'staff'),
  ('d8222222-2222-4222-8222-222222222222', '92222222-2222-4222-8222-222222222222', 'owner');

insert into public.subscriptions (business_id, plan_id, source, status, trial_ends_at)
select b, (select id from public.subscription_plans where code = 'solo'), 'trial', 'trialing', now() + interval '20 days'
from unnest(array['d8111111-1111-4111-8111-111111111111', 'd8222222-2222-4222-8222-222222222222']::uuid[]) b;

insert into public.stores (id, business_id, slug, name, slot_duration_min, slot_capacity, lead_time_min, max_days_ahead) values
  ('e8111111-1111-4111-8111-111111111111', 'd8111111-1111-4111-8111-111111111111', 'principal', 'Campagne A', 30, null, 0, 14),
  ('e8222222-2222-4222-8222-222222222222', 'd8222222-2222-4222-8222-222222222222', 'principal', 'Campagne B', 30, null, 0, 14);

insert into public.store_hours (business_id, store_id, weekday, kind, opens_at, closes_at)
select s.business_id, s.id, jour, 'pickup', '08:00', '12:00'
from public.stores s, generate_series(1, 7) as jour
where s.id in ('e8111111-1111-4111-8111-111111111111', 'e8222222-2222-4222-8222-222222222222');

insert into public.product_categories (id, business_id, name) values
  ('f8111111-1111-4111-8111-111111111111', 'd8111111-1111-4111-8111-111111111111', 'Pains'),
  ('f8222222-2222-4222-8222-222222222222', 'd8222222-2222-4222-8222-222222222222', 'Pains');

insert into public.products (id, business_id, category_id, name, base_price_cents, status) values
  ('a8111111-1111-4111-8111-111111111111', 'd8111111-1111-4111-8111-111111111111', 'f8111111-1111-4111-8111-111111111111', 'Croissant', 120, 'active'),
  ('a8222222-2222-4222-8222-222222222222', 'd8111111-1111-4111-8111-111111111111', 'f8111111-1111-4111-8111-111111111111', 'Tradition', 250, 'active'),
  ('a8333333-3333-4333-8333-333333333333', 'd8111111-1111-4111-8111-111111111111', 'f8111111-1111-4111-8111-111111111111', 'Éclair', 300, 'active'),
  ('a8444444-4444-4444-8444-444444444444', 'd8111111-1111-4111-8111-111111111111', 'f8111111-1111-4111-8111-111111111111', 'Tarte', 2000, 'active'),
  ('a8555555-5555-4555-8555-555555555555', 'd8222222-2222-4222-8222-222222222222', 'f8222222-2222-4222-8222-222222222222', 'Pain B', 200, 'active');

insert into public.product_store_availability (product_id, store_id, business_id, daily_quota) values
  ('a8111111-1111-4111-8111-111111111111', 'e8111111-1111-4111-8111-111111111111', 'd8111111-1111-4111-8111-111111111111', 6);

insert into public.product_options (id, business_id, product_id, name, option_type, is_required, max_select, position) values
  ('b8222222-2222-4222-8222-222222222222', 'd8111111-1111-4111-8111-111111111111', 'a8222222-2222-4222-8222-222222222222', 'Garnitures', 'multiple', false, 2, 0);

insert into public.product_option_values (id, business_id, option_id, label, price_delta_cents, is_available, position) values
  ('b8222222-2222-4222-8222-000000000001', 'd8111111-1111-4111-8111-111111111111', 'b8222222-2222-4222-8222-222222222222', 'Graines', 50, true, 0);

-- Droits ----------------------------------------------------------------------

select ok(
  not has_function_privilege('anon', 'public.enregistrer_campagne(jsonb)', 'execute')
  and not has_function_privilege('anon', 'public.publier_campagne(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.marquer_absent(uuid)', 'execute')
  and has_function_privilege('authenticated', 'public.enregistrer_campagne(jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'private.droit_campagnes(uuid)', 'execute'),
  'les campagnes s''écrivent seulement par un membre connecté, via les fonctions'
);
select ok(
  private.droit_campagnes('d8111111-1111-4111-8111-111111111111')
  and private.offre_campagnes('solo')
  and not private.offre_campagnes('starter'),
  'S8 : l''essai et les plans payants ont les campagnes, pas Starter'
);

-- Cycle de vie ----------------------------------------------------------------

select tests.devenir('91111111-1111-4111-8111-111111111111');

select lives_ok(
  $$ insert into ids select 'A', public.enregistrer_campagne(tests.campagne('first_buyers', 'Premiers', jsonb_build_array(
       tests.article('a8222222-2222-4222-8222-222222222222', 150),
       tests.article('a8444444-4444-4444-8444-444444444444', 1500, '{"max_par_commande": 1}')
     ), '{"limite_commandes": 2}')) $$,
  'le propriétaire enregistre un brouillon'
);
select throws_ok(
  $$ insert into public.campaigns (business_id, store_id, intent, name, slug, starts_at, ends_at, pickup_starts_at, pickup_ends_at)
     values ('d8111111-1111-4111-8111-111111111111', 'e8111111-1111-4111-8111-111111111111', 'happy_hour', 'X', 'x', now(), now() + interval '1 day', now(), now() + interval '1 day') $$,
  '42501', null,
  'aucune écriture directe dans la table des campagnes'
);
select throws_ok(
  $$ select public.enregistrer_campagne(tests.campagne('happy_hour', 'Cher', jsonb_build_array(tests.article('a8222222-2222-4222-8222-222222222222', 250)))) $$,
  'P0001', 'campagne_invalide',
  'un prix d''offre égal au prix habituel est refusé'
);
select throws_ok(
  $$ select public.enregistrer_campagne(tests.campagne('happy_hour', 'Ailleurs', jsonb_build_array(tests.article('a8555555-5555-4555-8555-555555555555', 100)))) $$,
  'P0001', 'campagne_invalide',
  'un produit d''une autre entreprise est refusé'
);

insert into ids select 'SansLimite', public.enregistrer_campagne(tests.campagne('first_buyers', 'Sans limite', jsonb_build_array(
  tests.article('a8333333-3333-4333-8333-333333333333', 200))));

select throws_ok(
  $$ select public.publier_campagne((select id from ids where nom = 'SansLimite')) $$,
  'P0001', 'campagne_invalide',
  '« X prochains acheteurs » exige une limite de commandes'
);
select lives_ok(
  $$ select public.publier_campagne((select id from ids where nom = 'A')) $$,
  'le propriétaire publie la campagne'
);
select throws_ok(
  $$ select public.enregistrer_campagne(tests.campagne('first_buyers', 'Premiers', '[]', jsonb_build_object('id', (select id from ids where nom = 'A'), 'limite_commandes', 5))) $$,
  'P0001', 'campagne_figee',
  'S3 : une campagne publiée ne se modifie plus'
);
select throws_ok(
  $$ select public.publier_campagne((select id from ids where nom = 'A')) $$,
  'P0001', 'campagne_figee',
  'une campagne publiée ne se republie pas'
);
select throws_ok(
  $$ update public.campaigns set orders_reserved = 0 where id = (select id from ids where nom = 'A') $$,
  '42501', null,
  'les compteurs ne se modifient pas à la main'
);

select tests.devenir('93333333-3333-4333-8333-333333333333');
select throws_ok(
  $$ select public.enregistrer_campagne(tests.campagne('happy_hour', 'Staff', jsonb_build_array(tests.article('a8333333-3333-4333-8333-333333333333', 200)))) $$,
  '42501', null,
  'un employé ne crée pas de campagne'
);

select tests.devenir('92222222-2222-4222-8222-222222222222');
select is(
  (select count(*)::integer from public.campaigns where business_id = 'd8111111-1111-4111-8111-111111111111'),
  0,
  'l''entreprise B ne lit pas les campagnes de A'
);
insert into ids select 'C', public.enregistrer_campagne(jsonb_build_object(
  'business_id', 'd8222222-2222-4222-8222-222222222222', 'store_id', 'e8222222-2222-4222-8222-222222222222',
  'intent', 'happy_hour', 'nom', 'Offre B', 'slug', 'offre-b',
  'debut', now() - interval '1 hour', 'fin', now() + interval '2 days',
  'retrait_debut', tests.creneau(1, '08:00'), 'retrait_fin', tests.creneau(1, '12:00'),
  'articles', jsonb_build_array(tests.article('a8555555-5555-4555-8555-555555555555', 150))
));
select public.publier_campagne((select id from ids where nom = 'C'));
insert into ids select 'D', public.enregistrer_campagne(jsonb_build_object(
  'business_id', 'd8222222-2222-4222-8222-222222222222', 'store_id', 'e8222222-2222-4222-8222-222222222222',
  'intent', 'happy_hour', 'nom', 'Offre B2', 'slug', 'offre-b2',
  'debut', now() - interval '1 hour', 'fin', now() + interval '2 days',
  'retrait_debut', tests.creneau(1, '08:00'), 'retrait_fin', tests.creneau(1, '12:00'),
  'articles', jsonb_build_array(tests.article('a8555555-5555-4555-8555-555555555555', 150))
));

select tests.anonyme();
select is(
  (select array_agg(slug::text order by slug) from public.campaigns where business_id = 'd8111111-1111-4111-8111-111111111111'),
  array['premiers'],
  'un visiteur voit la campagne publiée, pas le brouillon'
);

-- Commandes en offre ------------------------------------------------------------

select tests.serveur();

select lives_ok(
  $$ insert into cmds select 'c1', order_id from public.place_order(tests.commande(
       'c8000000-0000-4000-8000-000000000001', tests.creneau(1, '08:00'),
       jsonb_build_array(
         tests.ligne('a8222222-2222-4222-8222-222222222222', 2, jsonb_build_array(jsonb_build_object(
           'option', 'b8222222-2222-4222-8222-222222222222', 'valeurs', jsonb_build_array('b8222222-2222-4222-8222-000000000001')))),
         tests.ligne('a8333333-3333-4333-8333-333333333333', 1)
       ),
       '+33612345601', (select id from ids where nom = 'A'))) $$,
  'S6 : un panier mixte passe avec l''offre'
);
select is(
  (select total_cents from public.orders where id = (select id from cmds where nom = 'c1')),
  700,
  'total recalculé : 2 × (150 + 50 de garniture) + 300 au prix habituel'
);
select is(
  (select array[unit_price_cents, regular_unit_price_cents] from public.order_items
   where order_id = (select id from cmds where nom = 'c1') and campaign_item_id is not null),
  array[200, 300],
  'la ligne en offre garde son prix habituel, supplément compris'
);
select is(
  (select array[unit_price_cents, regular_unit_price_cents] from public.order_items
   where order_id = (select id from cmds where nom = 'c1') and campaign_item_id is null),
  array[300, 300],
  'la ligne hors offre reste au prix habituel'
);
select is(
  (select array[c.orders_reserved, ci.quantity_reserved]
   from public.campaigns c join public.campaign_items ci on ci.campaign_id = c.id
   where c.id = (select id from ids where nom = 'A') and ci.product_id = 'a8222222-2222-4222-8222-222222222222'),
  array[1, 2],
  'la commande réserve une place d''acheteur et deux pièces'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000002', tests.creneau(1, '09:00'),
       jsonb_build_array(tests.ligne('a8222222-2222-4222-8222-222222222222', 1)), '+33612345601', (select id from ids where nom = 'A'))) $$,
  'P0001', 'offre_deja_utilisee',
  'S4 : une seule commande active par téléphone et par campagne'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000003', tests.creneau(1, '09:00'),
       jsonb_build_array(tests.ligne('a8444444-4444-4444-8444-444444444444', 2)), '+33612345609', (select id from ids where nom = 'A'))) $$,
  'P0001', 'quantite_max',
  'le maximum par commande de l''offre s''applique'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000004', tests.creneau(2, '09:00'),
       jsonb_build_array(tests.ligne('a8222222-2222-4222-8222-222222222222', 1)), '+33612345609', (select id from ids where nom = 'A'))) $$,
  'P0001', 'creneau_hors_offre',
  'le retrait doit tomber dans la fenêtre de l''offre'
);
select lives_ok(
  $$ insert into cmds select 'c2', order_id from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000005', tests.creneau(1, '09:00'),
       jsonb_build_array(tests.ligne('a8222222-2222-4222-8222-222222222222', 1)), '+33612345602', (select id from ids where nom = 'A'))) $$,
  'un deuxième client profite de l''offre'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000006', tests.creneau(1, '09:00'),
       jsonb_build_array(tests.ligne('a8222222-2222-4222-8222-222222222222', 1)), '+33612345603', (select id from ids where nom = 'A'))) $$,
  'P0001', 'offre_epuisee',
  'au-delà de deux acheteurs, l''offre est épuisée'
);
select lives_ok(
  $$ insert into cmds select 'c3', order_id from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000007', tests.creneau(1, '09:00'),
       jsonb_build_array(tests.ligne('a8333333-3333-4333-8333-333333333333', 1)), '+33612345603', (select id from ids where nom = 'A'))) $$,
  'un panier sans produit en offre passe même si l''offre est épuisée'
);
select is(
  (select campaign_id from public.orders where id = (select id from cmds where nom = 'c3')),
  null,
  'une commande sans ligne en offre n''est pas attribuée à la campagne'
);

select private.transition_order_status((select id from cmds where nom = 'c1'), 'cancelled', 'Test', 'merchant');

select is(
  (select array[c.orders_reserved, ci.quantity_reserved]
   from public.campaigns c join public.campaign_items ci on ci.campaign_id = c.id
   where c.id = (select id from ids where nom = 'A') and ci.product_id = 'a8222222-2222-4222-8222-222222222222'),
  array[1, 1],
  'S4 : l''annulation libère la place d''acheteur et les pièces'
);
select is(
  (select cancel_reason::text from public.orders where id = (select id from cmds where nom = 'c1')),
  'merchant',
  'le motif d''annulation est enregistré'
);
select lives_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000008', tests.creneau(1, '10:00'),
       jsonb_build_array(tests.ligne('a8222222-2222-4222-8222-222222222222', 1)), '+33612345601', (select id from ids where nom = 'A'))) $$,
  'S4 : après annulation, le même client peut recommander'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000009', tests.creneau(1, '10:00'),
       jsonb_build_array(tests.ligne('a8222222-2222-4222-8222-222222222222', 1)), '+33612345609', (select id from ids where nom = 'C'))) $$,
  'P0001', 'offre_inactive',
  'la campagne d''une autre entreprise est refusée'
);

-- S5 : stock physique partagé ---------------------------------------------------

select tests.devenir('91111111-1111-4111-8111-111111111111');
insert into ids select 'Trop', public.enregistrer_campagne(tests.campagne('unsold', 'Trop', jsonb_build_array(
  tests.article('a8111111-1111-4111-8111-111111111111', 60, '{"quantite_max": 7}'))));
insert into ids select 'B', public.enregistrer_campagne(tests.campagne('unsold', 'Invendus', jsonb_build_array(
  tests.article('a8111111-1111-4111-8111-111111111111', 60, '{"quantite_max": 4}'))));

select throws_ok(
  $$ select public.publier_campagne((select id from ids where nom = 'Trop')) $$,
  'P0001', 'stock_insuffisant',
  'S5 : une offre d''un jour ne promet pas plus que le quota restant'
);
select lives_ok(
  $$ select public.publier_campagne((select id from ids where nom = 'B')) $$,
  'une offre d''invendus dans le quota se publie'
);

select tests.serveur();

select lives_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000010', tests.creneau(1, '09:00'),
       jsonb_build_array(tests.ligne('a8111111-1111-4111-8111-111111111111', 3)), '+33612345610')) $$,
  'trois croissants vendus au prix habituel'
);
select lives_ok(
  $$ insert into cmds select 'b1', order_id from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000011', tests.creneau(1, '09:00'),
       jsonb_build_array(tests.ligne('a8111111-1111-4111-8111-111111111111', 3)), '+33612345611', (select id from ids where nom = 'B'))) $$,
  'trois croissants vendus en offre'
);
select is(
  (select unit_price_cents from public.order_items where order_id = (select id from cmds where nom = 'b1')),
  60,
  'le prix de l''offre s''applique'
);
select is(
  (select reserved::integer from public.product_daily_usage
   where product_id = 'a8111111-1111-4111-8111-111111111111' and pickup_date = (now() at time zone 'Europe/Paris')::date + 1),
  6,
  'S5 : pièces en offre et au prix habituel partagent le même compteur'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000012', tests.creneau(1, '09:00'),
       jsonb_build_array(tests.ligne('a8111111-1111-4111-8111-111111111111', 1)), '+33612345612', (select id from ids where nom = 'B'))) $$,
  'P0001', 'quota_produit',
  'S5 : l''offre a encore de la marge, mais le stock physique est épuisé'
);
select is(
  (select quantity_reserved::integer from public.campaign_items where campaign_id = (select id from ids where nom = 'B')),
  3,
  'une commande refusée ne laisse aucune réservation'
);

-- Fenêtres, acompte et plafond de prix -------------------------------------------

select tests.devenir('91111111-1111-4111-8111-111111111111');
insert into ids select 'Futur', public.enregistrer_campagne(tests.campagne('happy_hour', 'Futur', jsonb_build_array(
  tests.article('a8333333-3333-4333-8333-333333333333', 200)), jsonb_build_object('debut', now() + interval '1 hour')));
insert into ids select 'Fini', public.enregistrer_campagne(tests.campagne('happy_hour', 'Fini', jsonb_build_array(
  tests.article('a8333333-3333-4333-8333-333333333333', 200))));
insert into ids select 'Acompte', public.enregistrer_campagne(tests.campagne('happy_hour', 'Acompte', jsonb_build_array(
  tests.article('a8333333-3333-4333-8333-333333333333', 200))));
insert into ids select 'Plafond', public.enregistrer_campagne(tests.campagne('happy_hour', 'Plafond', jsonb_build_array(
  tests.article('a8444444-4444-4444-8444-444444444444', 1500))));
select public.publier_campagne(id) from ids where nom in ('Futur', 'Fini', 'Acompte', 'Plafond');

select tests.serveur();
update public.campaigns set starts_at = now() - interval '2 hours', ends_at = now() - interval '1 minute'
where id = (select id from ids where nom = 'Fini');
update public.campaigns set deposit_type = 'fixed', deposit_value = 100
where id = (select id from ids where nom = 'Acompte');
update public.products set base_price_cents = 1000 where id = 'a8444444-4444-4444-8444-444444444444';

select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000020', tests.creneau(1, '11:00'),
       jsonb_build_array(tests.ligne('a8333333-3333-4333-8333-333333333333', 1)), '+33612345620', (select id from ids where nom = 'Futur'))) $$,
  'P0001', 'offre_inactive',
  'une offre pas encore commencée ne s''applique pas'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000021', tests.creneau(1, '11:00'),
       jsonb_build_array(tests.ligne('a8333333-3333-4333-8333-333333333333', 1)), '+33612345621', (select id from ids where nom = 'Fini'))) $$,
  'P0001', 'offre_inactive',
  'une offre terminée ne s''applique plus'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000022', tests.creneau(1, '11:00'),
       jsonb_build_array(tests.ligne('a8111111-1111-4111-8111-111111111111', 1)), '+33612345622', (select id from ids where nom = 'Trop'))) $$,
  'P0001', 'offre_inactive',
  'un brouillon ne s''applique pas'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000023', tests.creneau(1, '11:00'),
       jsonb_build_array(tests.ligne('a8333333-3333-4333-8333-333333333333', 1)), '+33612345623', (select id from ids where nom = 'Acompte'))) $$,
  'P0001', 'paiement_indisponible',
  'une offre avec acompte est refusée tant que le paiement en ligne n''existe pas'
);
select lives_ok(
  $$ insert into cmds select 'p1', order_id from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000024', tests.creneau(1, '11:00'),
       jsonb_build_array(tests.ligne('a8444444-4444-4444-8444-444444444444', 1)), '+33612345624', (select id from ids where nom = 'Plafond'))) $$,
  'une offre devenue plus chère que le prix habituel passe quand même'
);
select is(
  (select array[unit_price_cents, regular_unit_price_cents] from public.order_items where order_id = (select id from cmds where nom = 'p1')),
  array[1000, 1000],
  'le prix appliqué ne dépasse jamais le prix habituel'
);
select tests.anonyme();
select is(
  (select count(*)::integer from public.campaigns where id in (select id from ids where nom in ('Fini', 'Trop'))),
  0,
  'un visiteur ne voit ni une offre terminée ni un brouillon'
);

-- Droit perdu -------------------------------------------------------------------

select tests.serveur();
delete from public.subscriptions where business_id = 'd8222222-2222-4222-8222-222222222222';

select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000013', tests.creneau(1, '09:00'),
       jsonb_build_array(tests.ligne('a8555555-5555-4555-8555-555555555555', 1)), '+33612345613', (select id from ids where nom = 'C'),
       'd8222222-2222-4222-8222-222222222222', 'e8222222-2222-4222-8222-222222222222')) $$,
  'P0001', 'offre_indisponible',
  'S8 : sans droit, l''offre publiée ne s''applique plus'
);
select tests.devenir('92222222-2222-4222-8222-222222222222');
select throws_ok(
  $$ select public.publier_campagne((select id from ids where nom = 'D')) $$,
  'P0001', 'offre_indisponible',
  'S8 : Starter ne publie pas de campagne'
);

-- Clôture et archivage ------------------------------------------------------------

select tests.devenir('91111111-1111-4111-8111-111111111111');
select lives_ok(
  $$ select public.cloturer_campagne((select id from ids where nom = 'A')) $$,
  'le propriétaire clôture la campagne'
);
select tests.serveur();
select throws_ok(
  $$ select * from public.place_order(tests.commande('c8000000-0000-4000-8000-000000000014', tests.creneau(1, '11:00'),
       jsonb_build_array(tests.ligne('a8222222-2222-4222-8222-222222222222', 1)), '+33612345614', (select id from ids where nom = 'A'))) $$,
  'P0001', 'offre_inactive',
  'une campagne clôturée ne prend plus de commande'
);
select tests.anonyme();
select is(
  (select count(*)::integer from public.campaigns where id = (select id from ids where nom = 'A')),
  0,
  'une campagne clôturée disparaît de la vitrine'
);

select tests.devenir('91111111-1111-4111-8111-111111111111');
select throws_ok(
  $$ select public.archiver_campagne((select id from ids where nom = 'B')) $$,
  'P0001', 'campagne_en_cours',
  'une campagne en cours ne s''archive pas'
);
select lives_ok(
  $$ select public.archiver_campagne((select id from ids where nom = 'A')) $$,
  'une campagne clôturée s''archive'
);
select is(
  (select status::text from public.campaigns where id = (select id from ids where nom = 'A')),
  'archived',
  'la campagne archivée garde son historique'
);
select lives_ok(
  $$ select public.archiver_campagne((select id from ids where nom = 'SansLimite')) $$,
  'un brouillon se supprime'
);
select is(
  (select count(*)::integer from public.campaigns where id = (select id from ids where nom = 'SansLimite')),
  0,
  'le brouillon supprimé n''existe plus'
);

-- Absence -------------------------------------------------------------------------

select tests.serveur();
select private.transition_order_status((select id from cmds where nom = 'b1'), 'confirmed', null, 'merchant');
select private.transition_order_status((select id from cmds where nom = 'c2'), 'confirmed', null, 'merchant');

select tests.devenir('91111111-1111-4111-8111-111111111111');
select throws_ok(
  $$ select public.marquer_absent((select id from cmds where nom = 'b1')) $$,
  'P0001', 'absence_impossible',
  'on ne déclare pas un client absent avant son créneau'
);

select tests.serveur();
update public.orders
set pickup_starts_at = now() - interval '1 hour', pickup_ends_at = now() - interval '30 minutes'
where id = (select id from cmds where nom = 'b1');
update public.orders
set pickup_starts_at = now() - interval '73 hours', pickup_ends_at = now() - interval '72 hours'
where id = (select id from cmds where nom = 'c2');

select tests.devenir('92222222-2222-4222-8222-222222222222');
select throws_ok(
  $$ select public.marquer_absent((select id from cmds where nom = 'b1')) $$,
  '42501', null,
  'une autre entreprise ne déclare pas d''absence'
);

select tests.devenir('91111111-1111-4111-8111-111111111111');
select lives_ok(
  $$ select public.marquer_absent((select id from cmds where nom = 'b1')) $$,
  'le commerçant déclare le client absent après le créneau'
);
select is(
  (select array[status::text, cancel_reason::text] from public.orders where id = (select id from cmds where nom = 'b1')),
  array['cancelled', 'no_show'],
  'l''absence annule la commande avec son motif'
);
select is(
  (select array[c.orders_reserved, ci.quantity_reserved]
   from public.campaigns c join public.campaign_items ci on ci.campaign_id = c.id
   where c.id = (select id from ids where nom = 'B')),
  array[0, 0],
  'l''absence libère les compteurs de l''offre'
);
select throws_ok(
  $$ select public.marquer_absent((select id from cmds where nom = 'c2')) $$,
  'P0001', 'absence_impossible',
  'au-delà de 48 h après le créneau, l''absence ne se déclare plus'
);

select * from finish();
rollback;
