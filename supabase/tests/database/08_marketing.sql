begin;

create extension if not exists pgtap with schema extensions;
set search_path to public, extensions, private, tests, pg_catalog;

select plan(25);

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

create function tests.campagne(
  p_intent text, p_nom text, p_articles jsonb, p_extra jsonb default '{}'::jsonb,
  p_retrait_debut time default '08:00', p_retrait_fin time default '12:00'
)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'business_id', 'd9111111-1111-4111-8111-111111111111',
    'store_id', 'e9111111-1111-4111-8111-111111111111',
    'intent', p_intent,
    'nom', p_nom,
    'slug', p_nom,
    'description', '',
    'debut', now() - interval '1 hour',
    'fin', tests.creneau(1, p_retrait_fin),
    'retrait_debut', tests.creneau(1, p_retrait_debut),
    'retrait_fin', tests.creneau(1, p_retrait_fin),
    'articles', p_articles
  ) || p_extra;
$$;

create function tests.commande(p_cle uuid, p_creneau timestamptz, p_produit uuid, p_quantite integer, p_telephone text, p_campagne uuid)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'business_id', 'd9111111-1111-4111-8111-111111111111',
    'store_id', 'e9111111-1111-4111-8111-111111111111',
    'cle', p_cle,
    'creneau', p_creneau,
    'conditions_acceptees', true,
    'client', jsonb_build_object(
      'prenom', 'Lucie', 'nom', 'Fictive', 'email', 'lucie.fictive@example.test', 'telephone', p_telephone
    ),
    'lignes', jsonb_build_array(jsonb_build_object('produit', p_produit, 'quantite', p_quantite, 'options', '[]'::jsonb, 'prix_unitaire_cents', 1)),
    'campagne', p_campagne
  );
$$;

grant usage on schema tests to anon, authenticated;
grant execute on all functions in schema tests to anon, authenticated;

create temporary table ids (nom text primary key, id uuid not null);
create temporary table cmds (nom text primary key, id uuid not null);
create temporary table bilans as
select null::text as nom, b.* from public.bilans_campagnes(null) b with no data;
grant all on ids, cmds, bilans to anon, authenticated;

-- Jeu de données fictif ----------------------------------------------------

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '94111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'marketing.a@example.test', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '95222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated', 'marketing.b@example.test', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '96333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated', 'marketing.c@example.test', now(), '{}', now(), now());

insert into public.businesses (id, slug, name, siren, status, published_at, contact_email, onboarding_step) values
  ('d9111111-1111-4111-8111-111111111111', 'marketing-a', 'Marketing A', '111111118', 'published', now(), null, 5),
  ('d9222222-2222-4222-8222-222222222222', 'marketing-b', 'Marketing B', '222222226', 'published', now(), null, 5),
  ('d9333333-3333-4333-8333-333333333333', 'marketing-c', 'Marketing C', '333333334', 'published', now(), null, 5);

insert into public.business_members (business_id, user_id, role) values
  ('d9111111-1111-4111-8111-111111111111', '94111111-1111-4111-8111-111111111111', 'owner'),
  ('d9222222-2222-4222-8222-222222222222', '95222222-2222-4222-8222-222222222222', 'owner'),
  ('d9333333-3333-4333-8333-333333333333', '96333333-3333-4333-8333-333333333333', 'owner');

insert into public.subscriptions (business_id, plan_id, source, status, trial_ends_at)
select b, (select id from public.subscription_plans where code = 'solo'), 'trial', 'trialing', now() + interval '20 days'
from unnest(array['d9111111-1111-4111-8111-111111111111', 'd9222222-2222-4222-8222-222222222222']::uuid[]) b;

insert into public.subscriptions (business_id, plan_id, source, status, stripe_subscription_id, "interval")
values ('d9333333-3333-4333-8333-333333333333', (select id from public.subscription_plans where code = 'starter'),
        'stripe', 'active', 'sub_test_marketing_c', 'month');

insert into public.stores (id, business_id, slug, name, slot_duration_min, slot_capacity, lead_time_min, max_days_ahead) values
  ('e9111111-1111-4111-8111-111111111111', 'd9111111-1111-4111-8111-111111111111', 'principal', 'Marketing A', 30, null, 0, 14);

insert into public.store_hours (business_id, store_id, weekday, kind, opens_at, closes_at)
select 'd9111111-1111-4111-8111-111111111111', 'e9111111-1111-4111-8111-111111111111', jour, 'pickup', '08:00', '12:00'
from generate_series(1, 7) as jour;

insert into public.product_categories (id, business_id, name) values
  ('f9111111-1111-4111-8111-111111111111', 'd9111111-1111-4111-8111-111111111111', 'Pains');

insert into public.products (id, business_id, category_id, name, base_price_cents, status) values
  ('a9111111-1111-4111-8111-111111111111', 'd9111111-1111-4111-8111-111111111111', 'f9111111-1111-4111-8111-111111111111', 'Croissant', 120, 'active'),
  ('a9222222-2222-4222-8222-222222222222', 'd9111111-1111-4111-8111-111111111111', 'f9111111-1111-4111-8111-111111111111', 'Tradition', 250, 'active'),
  ('a9333333-3333-4333-8333-333333333333', 'd9111111-1111-4111-8111-111111111111', 'f9111111-1111-4111-8111-111111111111', 'Éclair', 300, 'active');

-- Droit lu par l'interface ---------------------------------------------------------

select ok(
  not has_function_privilege('anon', 'public.droit_campagnes(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.bilans_campagnes(uuid)', 'execute'),
  'le droit et la carte de suivi ne sont pas ouverts aux visiteurs'
);

select tests.devenir('94111111-1111-4111-8111-111111111111');
select ok(public.droit_campagnes('d9111111-1111-4111-8111-111111111111'), 'un membre en essai a les campagnes');

select tests.devenir('96333333-3333-4333-8333-333333333333');
select ok(not public.droit_campagnes('d9333333-3333-4333-8333-333333333333'), 'S8 : Starter n''a pas les campagnes');

select tests.devenir('95222222-2222-4222-8222-222222222222');
select ok(not public.droit_campagnes('d9111111-1111-4111-8111-111111111111'), 'le droit d''une autre entreprise ne se lit pas');

-- Invendus : quantité obligatoire, stock de l'offre ----------------------------------

select tests.devenir('94111111-1111-4111-8111-111111111111');

insert into ids select 'InvendusSansQuantite', public.enregistrer_campagne(tests.campagne('unsold', 'invendus-sans', jsonb_build_array(
  jsonb_build_object('produit', 'a9111111-1111-4111-8111-111111111111', 'prix', 80))));
select throws_ok(
  $$ select public.publier_campagne((select id from ids where nom = 'InvendusSansQuantite')) $$,
  'P0001', 'campagne_invalide',
  'invendus : chaque produit doit avoir une quantité'
);

insert into ids select 'Invendus', public.enregistrer_campagne(tests.campagne('unsold', 'invendus', jsonb_build_array(
  jsonb_build_object('produit', 'a9111111-1111-4111-8111-111111111111', 'prix', 80, 'quantite_max', 3))));
select lives_ok(
  $$ select public.publier_campagne((select id from ids where nom = 'Invendus')) $$,
  'invendus : publication avec la quantité'
);

select tests.serveur();
select lives_ok(
  $$ insert into cmds select 'inv1', order_id from public.place_order(tests.commande('c9000000-0000-4000-8000-000000000001',
       tests.creneau(1, '09:00'), 'a9111111-1111-4111-8111-111111111111', 2, '+33612345701', (select id from ids where nom = 'Invendus'))) $$,
  'invendus : une commande prend 2 des 3 pièces'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c9000000-0000-4000-8000-000000000002',
       tests.creneau(1, '09:00'), 'a9111111-1111-4111-8111-111111111111', 2, '+33612345702', (select id from ids where nom = 'Invendus'))) $$,
  'P0001', 'offre_epuisee',
  'invendus : au-delà des pièces restantes, l''offre est épuisée'
);
select lives_ok(
  $$ insert into cmds select 'inv2', order_id from public.place_order(tests.commande('c9000000-0000-4000-8000-000000000003',
       tests.creneau(1, '09:00'), 'a9111111-1111-4111-8111-111111111111', 1, '+33612345703', (select id from ids where nom = 'Invendus'))) $$,
  'invendus : la dernière pièce part'
);
select private.transition_order_status((select id from cmds where nom = 'inv2'), 'cancelled', 'Test', 'merchant');

-- Happy hour : fenêtre unique de retrait ----------------------------------------------

select tests.devenir('94111111-1111-4111-8111-111111111111');
insert into ids select 'HappyHour', public.enregistrer_campagne(tests.campagne('happy_hour', 'happy-hour', jsonb_build_array(
  jsonb_build_object('produit', 'a9222222-2222-4222-8222-222222222222', 'prix', 200)), '{}', '10:00', '11:00'));
select lives_ok(
  $$ select public.publier_campagne((select id from ids where nom = 'HappyHour')) $$,
  'happy hour : publication'
);

select tests.serveur();
select throws_ok(
  $$ select * from public.place_order(tests.commande('c9000000-0000-4000-8000-000000000004',
       tests.creneau(1, '08:30'), 'a9222222-2222-4222-8222-222222222222', 1, '+33612345704', (select id from ids where nom = 'HappyHour'))) $$,
  'P0001', 'creneau_hors_offre',
  'happy hour : un créneau hors de la fenêtre est refusé'
);
select lives_ok(
  $$ insert into cmds select 'hh1', order_id from public.place_order(tests.commande('c9000000-0000-4000-8000-000000000005',
       tests.creneau(1, '10:00'), 'a9222222-2222-4222-8222-222222222222', 3, '+33612345705', (select id from ids where nom = 'HappyHour'))) $$,
  'happy hour : un créneau dans la fenêtre est accepté'
);

-- X prochains acheteurs : limite de commandes -----------------------------------------

select tests.devenir('94111111-1111-4111-8111-111111111111');
insert into ids select 'Premiers', public.enregistrer_campagne(tests.campagne('first_buyers', 'premiers', jsonb_build_array(
  jsonb_build_object('produit', 'a9333333-3333-4333-8333-333333333333', 'prix', 200)), '{"limite_commandes": 1}'));
select lives_ok(
  $$ select public.publier_campagne((select id from ids where nom = 'Premiers')) $$,
  'premiers acheteurs : publication avec une limite'
);

select tests.serveur();
select lives_ok(
  $$ insert into cmds select 'pr1', order_id from public.place_order(tests.commande('c9000000-0000-4000-8000-000000000006',
       tests.creneau(1, '09:00'), 'a9333333-3333-4333-8333-333333333333', 1, '+33612345706', (select id from ids where nom = 'Premiers'))) $$,
  'premiers acheteurs : le premier passe'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c9000000-0000-4000-8000-000000000007',
       tests.creneau(1, '09:00'), 'a9333333-3333-4333-8333-333333333333', 1, '+33612345707', (select id from ids where nom = 'Premiers'))) $$,
  'P0001', 'offre_epuisee',
  'premiers acheteurs : la place suivante n''existe plus'
);

select private.transition_order_status((select id from cmds where nom = 'pr1'), 'confirmed', null, 'merchant');
select private.transition_order_status((select id from cmds where nom = 'pr1'), 'preparing', null, 'merchant');
select private.transition_order_status((select id from cmds where nom = 'pr1'), 'ready', null, 'merchant');
select private.transition_order_status((select id from cmds where nom = 'pr1'), 'picked_up', null, 'merchant');

-- Absence sur la commande happy hour, après son créneau.
select private.transition_order_status((select id from cmds where nom = 'hh1'), 'confirmed', null, 'merchant');
update public.orders
set pickup_starts_at = now() - interval '1 hour', pickup_ends_at = now() - interval '30 minutes'
where id = (select id from cmds where nom = 'hh1');

select tests.devenir('94111111-1111-4111-8111-111111111111');
select public.marquer_absent((select id from cmds where nom = 'hh1'));

-- Carte de suivi ------------------------------------------------------------------------

insert into bilans
select i.nom, b.*
from public.bilans_campagnes('d9111111-1111-4111-8111-111111111111') b
join ids i on i.id = b.campaign_id;

select is(
  (select count(*)::integer from bilans),
  4,
  'une ligne par campagne, brouillons compris'
);
select is(
  (select array[commandes, pieces, montant_commande_cents, montant_retire_cents, remise_cents, annulations, absences]
   from bilans where nom = 'Invendus'),
  array[1, 2, 160, 0, 80, 1, 0],
  'invendus : 2 pièces via l''offre, 160 € commandés, remise 80, une annulation'
);
select is(
  (select array[commandes, pieces, montant_commande_cents, montant_retire_cents, remise_cents, annulations, absences]
   from bilans where nom = 'HappyHour'),
  array[0, 0, 0, 0, 0, 1, 1],
  'happy hour : l''absence compte comme annulation et ne reste pas dans les ventes'
);
select is(
  (select array[commandes, pieces, montant_commande_cents, montant_retire_cents, remise_cents, annulations, absences]
   from bilans where nom = 'Premiers'),
  array[1, 1, 200, 200, 100, 0, 0],
  'premiers acheteurs : la commande retirée compte dans le montant retiré'
);
select is(
  (select array[commandes, pieces, annulations] from bilans where nom = 'InvendusSansQuantite'),
  array[0, 0, 0],
  'un brouillon sans commande a une carte vide'
);

-- Un panier mixte : seule la ligne en offre entre dans la carte.
select tests.serveur();
select lives_ok(
  $$ insert into cmds select 'mixte', order_id from public.place_order(jsonb_build_object(
       'business_id', 'd9111111-1111-4111-8111-111111111111',
       'store_id', 'e9111111-1111-4111-8111-111111111111',
       'cle', 'c9000000-0000-4000-8000-000000000008',
       'creneau', tests.creneau(1, '10:30'),
       'conditions_acceptees', true,
       'client', jsonb_build_object('prenom', 'Léa', 'nom', 'Fictive', 'email', 'lea.fictive@example.test', 'telephone', '+33612345708'),
       'lignes', jsonb_build_array(
         jsonb_build_object('produit', 'a9222222-2222-4222-8222-222222222222', 'quantite', 1, 'options', '[]'::jsonb, 'prix_unitaire_cents', 1),
         jsonb_build_object('produit', 'a9111111-1111-4111-8111-111111111111', 'quantite', 2, 'options', '[]'::jsonb, 'prix_unitaire_cents', 1)
       ),
       'campagne', (select id from ids where nom = 'HappyHour'))) $$,
  'happy hour : un panier mixte passe'
);
select tests.devenir('94111111-1111-4111-8111-111111111111');
select is(
  (select array[commandes, pieces, montant_commande_cents, remise_cents]
   from public.bilans_campagnes('d9111111-1111-4111-8111-111111111111') b
   where b.campaign_id = (select id from ids where nom = 'HappyHour')),
  array[1, 1, 200, 50],
  'panier mixte : seule la Tradition en offre compte, pas les croissants au prix habituel'
);
select is(
  (select total_cents from public.orders where id = (select id from cmds where nom = 'mixte')),
  440,
  'panier mixte : 200 en offre + 2 × 120 au prix habituel'
);

-- Isolation -------------------------------------------------------------------------------

select tests.devenir('95222222-2222-4222-8222-222222222222');
select is(
  (select count(*)::integer from public.bilans_campagnes('d9111111-1111-4111-8111-111111111111')),
  0,
  'une autre entreprise ne lit pas la carte de suivi'
);

select tests.devenir('94111111-1111-4111-8111-111111111111');
select is(
  (select count(*)::integer from public.bilans_campagnes('d9222222-2222-4222-8222-222222222222')),
  0,
  'le commerçant A ne lit pas les campagnes de B'
);

select * from finish();
rollback;
