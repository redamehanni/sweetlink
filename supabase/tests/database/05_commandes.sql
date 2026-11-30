begin;

create extension if not exists pgtap with schema extensions;
set search_path to public, extensions, private, tests, pg_catalog;

select plan(55);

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

-- Créneau local à Paris : jour relatif à aujourd'hui, heure locale.
create function tests.creneau(p_jours integer, p_heure time)
returns timestamptz
language sql
stable
as $$
  select ((((now() at time zone 'Europe/Paris')::date + p_jours) + p_heure) at time zone 'Europe/Paris');
$$;

create function tests.commande(p_cle uuid, p_creneau timestamptz, p_lignes jsonb, p_extra jsonb default '{}'::jsonb)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'business_id', 'd1111111-1111-4111-8111-111111111111',
    'store_id', 'e1111111-1111-4111-8111-111111111111',
    'cle', p_cle,
    'creneau', p_creneau,
    'conditions_acceptees', true,
    'client', jsonb_build_object(
      'prenom', 'Lucie', 'nom', 'Fictive', 'email', 'lucie.fictive@example.test',
      'telephone', '+33612345678', 'commentaire', 'Sans sac'
    ),
    'lignes', p_lignes
  ) || p_extra;
$$;

-- Une baguette tradition valide : cuisson obligatoire, deux garnitures, un message.
create function tests.ligne_p1(p_quantite integer default 1)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_array(jsonb_build_object(
    'produit', 'a1111111-1111-4111-8111-111111111111',
    'quantite', p_quantite,
    'prix_unitaire_cents', 1,
    'options', jsonb_build_array(
      jsonb_build_object('option', 'b1111111-1111-4111-8111-111111111111', 'valeurs', jsonb_build_array('b1111111-1111-4111-8111-000000000001')),
      jsonb_build_object('option', 'b2222222-2222-4222-8222-222222222222', 'valeurs', jsonb_build_array('b1111111-1111-4111-8111-000000000003', 'b1111111-1111-4111-8111-000000000004')),
      jsonb_build_object('option', 'b3333333-3333-4333-8333-333333333333', 'texte', 'Bravo')
    )
  ));
$$;

create function tests.ligne(p_produit uuid, p_quantite integer, p_options jsonb default '[]'::jsonb)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_array(jsonb_build_object('produit', p_produit, 'quantite', p_quantite, 'options', p_options));
$$;

grant usage on schema tests to anon, authenticated;
grant execute on all functions in schema tests to anon, authenticated;

-- Jeu de données fictif ----------------------------------------------------

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '71111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'commande.owner@example.test', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '73333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated', 'activation.owner@example.test', now(), '{}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '74444444-4444-4444-8444-444444444444', 'authenticated', 'authenticated', 'activation.staff@example.test', now(), '{}', now(), now());

insert into public.businesses (id, slug, name, siren, status, published_at, contact_email, onboarding_step) values
  ('d1111111-1111-4111-8111-111111111111', 'commande-test', 'Commande Test', '555555555', 'published', now(), 'boutique@example.test', 5),
  ('d2222222-2222-4222-8222-222222222222', 'commande-autre', 'Commande Autre', '666666666', 'published', now(), null, 5),
  ('d3333333-3333-4333-8333-333333333333', 'activation-test', 'Activation Test', '777777777', 'onboarding', null, null, 4);

insert into public.business_members (business_id, user_id, role) values
  ('d1111111-1111-4111-8111-111111111111', '71111111-1111-4111-8111-111111111111', 'owner'),
  ('d3333333-3333-4333-8333-333333333333', '73333333-3333-4333-8333-333333333333', 'owner'),
  ('d3333333-3333-4333-8333-333333333333', '74444444-4444-4444-8444-444444444444', 'staff');

insert into public.stores (id, business_id, slug, name, slot_duration_min, slot_capacity, lead_time_min, max_days_ahead) values
  ('e1111111-1111-4111-8111-111111111111', 'd1111111-1111-4111-8111-111111111111', 'principal', 'Commande Test', 30, 2, 0, 14),
  ('e2222222-2222-4222-8222-222222222222', 'd2222222-2222-4222-8222-222222222222', 'principal', 'Commande Autre', 30, null, 0, 14),
  ('e3333333-3333-4333-8333-333333333333', 'd3333333-3333-4333-8333-333333333333', 'principal', 'Activation Test', 15, null, 30, 7);

insert into public.store_hours (business_id, store_id, weekday, kind, opens_at, closes_at)
select 'd1111111-1111-4111-8111-111111111111', 'e1111111-1111-4111-8111-111111111111', jour, 'pickup', '08:00', '12:00'
from generate_series(1, 7) as jour;

insert into public.product_categories (id, business_id, name) values
  ('f1111111-1111-4111-8111-111111111111', 'd1111111-1111-4111-8111-111111111111', 'Pains'),
  ('f2222222-2222-4222-8222-222222222222', 'd2222222-2222-4222-8222-222222222222', 'Pains'),
  ('f3333333-3333-4333-8333-333333333333', 'd3333333-3333-4333-8333-333333333333', 'Pains');

insert into public.products (id, business_id, category_id, name, base_price_cents, status, max_per_order) values
  ('a1111111-1111-4111-8111-111111111111', 'd1111111-1111-4111-8111-111111111111', 'f1111111-1111-4111-8111-111111111111', 'Tradition', 250, 'active', null),
  ('a2222222-2222-4222-8222-222222222222', 'd1111111-1111-4111-8111-111111111111', 'f1111111-1111-4111-8111-111111111111', 'Brouillon', 100, 'draft', null),
  ('a3333333-3333-4333-8333-333333333333', 'd2222222-2222-4222-8222-222222222222', 'f2222222-2222-4222-8222-222222222222', 'Ailleurs', 100, 'active', null),
  ('a4444444-4444-4444-8444-444444444444', 'd1111111-1111-4111-8111-111111111111', 'f1111111-1111-4111-8111-111111111111', 'Fraisier', 3000, 'active', null),
  ('a5555555-5555-4555-8555-555555555555', 'd1111111-1111-4111-8111-111111111111', 'f1111111-1111-4111-8111-111111111111', 'Pain de mie', 400, 'active', 2),
  ('a6666666-6666-4666-8666-666666666666', 'd3333333-3333-4333-8333-333333333333', 'f3333333-3333-4333-8333-333333333333', 'Croissant', 120, 'draft', null);

insert into public.product_store_availability (product_id, store_id, business_id, daily_quota, price_override_cents) values
  ('a4444444-4444-4444-8444-444444444444', 'e1111111-1111-4111-8111-111111111111', 'd1111111-1111-4111-8111-111111111111', 3, 2800);

insert into public.product_options (id, business_id, product_id, name, option_type, is_required, max_select, max_length, position) values
  ('b1111111-1111-4111-8111-111111111111', 'd1111111-1111-4111-8111-111111111111', 'a1111111-1111-4111-8111-111111111111', 'Cuisson', 'single', true, null, null, 0),
  ('b2222222-2222-4222-8222-222222222222', 'd1111111-1111-4111-8111-111111111111', 'a1111111-1111-4111-8111-111111111111', 'Garnitures', 'multiple', false, 2, null, 1),
  ('b3333333-3333-4333-8333-333333333333', 'd1111111-1111-4111-8111-111111111111', 'a1111111-1111-4111-8111-111111111111', 'Message', 'text', false, null, 10, 2),
  ('b4444444-4444-4444-8444-444444444444', 'd1111111-1111-4111-8111-111111111111', 'a5555555-5555-4555-8555-555555555555', 'Tranché', 'single', false, null, null, 0);

insert into public.product_option_values (id, business_id, option_id, label, price_delta_cents, is_available, position) values
  ('b1111111-1111-4111-8111-000000000001', 'd1111111-1111-4111-8111-111111111111', 'b1111111-1111-4111-8111-111111111111', 'Bien cuite', 0, true, 0),
  ('b1111111-1111-4111-8111-000000000002', 'd1111111-1111-4111-8111-111111111111', 'b1111111-1111-4111-8111-111111111111', 'Dorée', 20, false, 1),
  ('b1111111-1111-4111-8111-000000000003', 'd1111111-1111-4111-8111-111111111111', 'b2222222-2222-4222-8222-222222222222', 'Graines', 50, true, 0),
  ('b1111111-1111-4111-8111-000000000004', 'd1111111-1111-4111-8111-111111111111', 'b2222222-2222-4222-8222-222222222222', 'Noix', 30, true, 1),
  ('b1111111-1111-4111-8111-000000000005', 'd1111111-1111-4111-8111-111111111111', 'b2222222-2222-4222-8222-222222222222', 'Olives', 10, true, 2),
  ('b1111111-1111-4111-8111-000000000006', 'd1111111-1111-4111-8111-111111111111', 'b4444444-4444-4444-8444-444444444444', 'Oui', 0, true, 0);

-- Droits ----------------------------------------------------------------------

select ok(
  not has_function_privilege('anon', 'public.place_order(jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'public.place_order(jsonb)', 'execute')
  and not has_function_privilege('anon', 'private.place_order(jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'private.place_order(jsonb)', 'execute')
  and has_function_privilege('service_role', 'public.place_order(jsonb)', 'execute'),
  'seul le serveur peut passer une commande'
);
select ok(
  has_function_privilege('anon', 'public.creneaux_disponibles(uuid)', 'execute')
  and has_function_privilege('anon', 'public.commande_publique(uuid)', 'execute')
  and not has_function_privilege('anon', 'private.grille_creneaux(uuid, date)', 'execute')
  and not has_function_privilege('anon', 'private.release_order_reservations(uuid)', 'execute'),
  'un visiteur lit les créneaux et son récapitulatif, rien d''autre'
);
select ok(
  not has_function_privilege('anon', 'public.publier_boutique(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.terminer_etape_horaires(uuid)', 'execute'),
  'la mise en ligne n''est pas ouverte aux visiteurs'
);

-- Grille et changements d'heure --------------------------------------------------

select is(
  (select min(starts_at) from private.grille_creneaux('e1111111-1111-4111-8111-111111111111', '2027-03-27')),
  '2027-03-27 07:00:00+00'::timestamptz,
  'samedi 27 mars 2027 : 8 h à Paris vaut 7 h UTC (heure d''hiver)'
);
select is(
  (select min(starts_at) from private.grille_creneaux('e1111111-1111-4111-8111-111111111111', '2027-03-28')),
  '2027-03-28 06:00:00+00'::timestamptz,
  'dimanche 28 mars 2027 : 8 h à Paris vaut 6 h UTC (heure d''été)'
);
select is(
  (select min(starts_at) from private.grille_creneaux('e1111111-1111-4111-8111-111111111111', '2027-10-31')),
  '2027-10-31 07:00:00+00'::timestamptz,
  'dimanche 31 octobre 2027 : retour à l''heure d''hiver'
);
select is(
  (select count(*)::integer from private.grille_creneaux('e1111111-1111-4111-8111-111111111111', '2027-03-28')),
  8,
  'le jour du changement d''heure garde huit créneaux de 30 minutes'
);
select is(
  (select max(ends_at) - min(starts_at) from private.grille_creneaux('e1111111-1111-4111-8111-111111111111', '2027-10-31')),
  interval '4 hours',
  'la matinée de retrait dure toujours quatre heures'
);

insert into public.pickup_exceptions (business_id, store_id, date, kind)
values ('d1111111-1111-4111-8111-111111111111', 'e1111111-1111-4111-8111-111111111111', (now() at time zone 'Europe/Paris')::date + 3, 'closed');
insert into public.pickup_exceptions (business_id, store_id, date, kind, opens_at, closes_at)
values ('d1111111-1111-4111-8111-111111111111', 'e1111111-1111-4111-8111-111111111111', (now() at time zone 'Europe/Paris')::date + 4, 'custom_hours', '15:00', '16:00');

select is_empty(
  $$ select 1 from private.grille_creneaux('e1111111-1111-4111-8111-111111111111', (now() at time zone 'Europe/Paris')::date + 3) $$,
  'un jour de fermeture n''a aucun créneau'
);
select results_eq(
  $$ select starts_at from private.grille_creneaux('e1111111-1111-4111-8111-111111111111', (now() at time zone 'Europe/Paris')::date + 4) $$,
  $$ values (tests.creneau(4, '15:00')), (tests.creneau(4, '15:30')) $$,
  'des horaires exceptionnels remplacent ceux de la semaine'
);

select tests.anonyme();
select ok(
  (select count(*) from public.creneaux_disponibles('e1111111-1111-4111-8111-111111111111')) > 0
  and not exists (
    select 1 from public.creneaux_disponibles('e1111111-1111-4111-8111-111111111111')
    where (starts_at at time zone 'Europe/Paris')::date = (now() at time zone 'Europe/Paris')::date + 3
  ),
  'un visiteur voit les créneaux, sans le jour fermé'
);
select is(
  (select restant from public.creneaux_disponibles('e1111111-1111-4111-8111-111111111111') where starts_at = tests.creneau(1, '08:00')),
  2,
  'la place restante est la capacité du créneau'
);
select is_empty(
  $$ select 1 from public.creneaux_disponibles('e3333333-3333-4333-8333-333333333333') $$,
  'une boutique non publiée ne montre aucun créneau'
);

-- Commande nominale ---------------------------------------------------------------

select tests.serveur();

select order_number from public.place_order(tests.commande('c0000000-0000-4000-8000-000000000001', tests.creneau(1, '08:00'), tests.ligne_p1(2)));
select is(
  (select total_cents from public.orders where idempotency_key = 'c0000000-0000-4000-8000-000000000001'),
  660,
  'le total est recalculé depuis la base : (250 + 50 + 30) × 2'
);
select results_eq(
  $$ select status::text, payment_mode::text, payment_status::text, order_number, customer_email::text
     from public.orders where idempotency_key = 'c0000000-0000-4000-8000-000000000001' $$,
  $$ values ('new', 'at_pickup', 'unpaid', 'COM-0001', 'lucie.fictive@example.test') $$,
  'la commande est nouvelle, à payer au retrait, numérotée'
);
select is(
  (select jsonb_array_length(options) from public.order_items i
    join public.orders o on o.id = i.order_id
    where o.idempotency_key = 'c0000000-0000-4000-8000-000000000001'),
  3,
  'les options choisies sont figées dans la ligne'
);
select is(
  (select unit_price_cents from public.order_items i
    join public.orders o on o.id = i.order_id
    where o.idempotency_key = 'c0000000-0000-4000-8000-000000000001'),
  330,
  'le prix envoyé par le navigateur est ignoré'
);
select ok(
  (select count(*) from public.order_status_history h join public.orders o on o.id = h.order_id
    where o.idempotency_key = 'c0000000-0000-4000-8000-000000000001') = 1
  and (select count(*) from public.notifications n join public.orders o on o.id = n.order_id
    where o.idempotency_key = 'c0000000-0000-4000-8000-000000000001' and n.status = 'pending') = 2,
  'l''historique et la file de notifications sont écrits dans la même transaction'
);
select is(
  (select booked from public.pickup_slots where store_id = 'e1111111-1111-4111-8111-111111111111' and starts_at = tests.creneau(1, '08:00')),
  1::smallint,
  'la première commande matérialise et réserve le créneau'
);

-- Idempotence
select is(
  (select deja_existante from public.place_order(tests.commande('c0000000-0000-4000-8000-000000000001', tests.creneau(1, '08:00'), tests.ligne_p1(2)))),
  true,
  'renvoyer la même clé renvoie la même commande'
);
select ok(
  (select count(*) from public.orders where business_id = 'd1111111-1111-4111-8111-111111111111') = 1
  and (select booked from public.pickup_slots where starts_at = tests.creneau(1, '08:00') and store_id = 'e1111111-1111-4111-8111-111111111111') = 1,
  'un double envoi ne crée ni commande ni réservation de plus'
);

-- Capacité
select lives_ok(
  $$ select * from public.place_order(tests.commande('c0000000-0000-4000-8000-000000000002', tests.creneau(1, '08:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1))) $$,
  'la deuxième place du créneau est réservée'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande('c0000000-0000-4000-8000-000000000003', tests.creneau(1, '08:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1))) $$,
  'P0001', 'creneau_complet',
  'un créneau plein refuse la commande'
);

select tests.anonyme();
select is_empty(
  $$ select 1 from public.creneaux_disponibles('e1111111-1111-4111-8111-111111111111') where starts_at = tests.creneau(1, '08:00') $$,
  'un créneau plein disparaît de la liste publique'
);

-- Suivi public
select throws_ok(
  $$ select id from public.orders $$,
  '42501', null,
  'un visiteur ne lit pas la table des commandes'
);
select tests.serveur();
create temporary table jeton as
select public_token from public.orders where idempotency_key = 'c0000000-0000-4000-8000-000000000001';
grant select on jeton to anon;
select tests.anonyme();
select is(
  (select public.commande_publique(public_token) ->> 'numero' from jeton),
  'COM-0001',
  'le jeton donne le récapitulatif'
);
select ok(
  (select public.commande_publique(public_token)::text from jeton) not like '%lucie.fictive@example.test%'
  and (select public.commande_publique(public_token)::text from jeton) not like '%+33612345678%'
  and (select public.commande_publique(public_token)::text from jeton) not like '%Fictive%',
  'le récapitulatif ne contient ni courriel, ni téléphone, ni nom de famille'
);
select is(
  public.commande_publique('00000000-0000-4000-8000-000000000000'),
  null,
  'un jeton inconnu ne renvoie rien'
);

-- Refus ------------------------------------------------------------------------------

select tests.serveur();

select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:00'), tests.ligne('a2222222-2222-4222-8222-222222222222', 1))) $$,
  'P0001', 'produit_indisponible',
  'un brouillon ne se commande pas'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:00'), tests.ligne('a3333333-3333-4333-8333-333333333333', 1))) $$,
  'P0001', 'produit_indisponible',
  'le produit d''une autre boutique ne se commande pas'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:00'), tests.ligne('a1111111-1111-4111-8111-111111111111', 1))) $$,
  'P0001', 'option_requise',
  'une option obligatoire manquante est refusée'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:00'), tests.ligne('a1111111-1111-4111-8111-111111111111', 1,
     '[{"option":"b1111111-1111-4111-8111-111111111111","valeurs":["b1111111-1111-4111-8111-000000000002"]}]'))) $$,
  'P0001', 'option_invalide',
  'un choix indisponible est refusé'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:00'), tests.ligne('a1111111-1111-4111-8111-111111111111', 1,
     '[{"option":"b1111111-1111-4111-8111-111111111111","valeurs":["b1111111-1111-4111-8111-000000000001"]},
       {"option":"b2222222-2222-4222-8222-222222222222","valeurs":["b1111111-1111-4111-8111-000000000003","b1111111-1111-4111-8111-000000000004","b1111111-1111-4111-8111-000000000005"]}]'))) $$,
  'P0001', 'option_invalide',
  'le nombre maximal de choix est respecté'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:00'), tests.ligne('a1111111-1111-4111-8111-111111111111', 1,
     '[{"option":"b1111111-1111-4111-8111-111111111111","valeurs":["b1111111-1111-4111-8111-000000000001"]},
       {"option":"b3333333-3333-4333-8333-333333333333","texte":"Joyeux anniversaire"}]'))) $$,
  'P0001', 'option_invalide',
  'un message trop long est refusé'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:00'), tests.ligne('a1111111-1111-4111-8111-111111111111', 1,
     '[{"option":"b1111111-1111-4111-8111-111111111111","valeurs":["b1111111-1111-4111-8111-000000000001"]},
       {"option":"b4444444-4444-4444-8444-444444444444","valeurs":["b1111111-1111-4111-8111-000000000006"]}]'))) $$,
  'P0001', 'option_invalide',
  'une option d''un autre produit est refusée'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 3))) $$,
  'P0001', 'quantite_max',
  'la quantité maximale par commande est respectée'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:10'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1))) $$,
  'P0001', 'creneau_invalide',
  'une heure hors de la grille est refusée'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '13:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1))) $$,
  'P0001', 'creneau_invalide',
  'une heure hors des horaires de retrait est refusée'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(3, '09:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1))) $$,
  'P0001', 'creneau_invalide',
  'un jour de fermeture est refusé'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(30, '09:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1))) $$,
  'P0001', 'creneau_invalide',
  'un jour au-delà de l''horizon de réservation est refusé'
);

update public.stores set lead_time_min = 4 * 24 * 60 where id = 'e1111111-1111-4111-8111-111111111111';
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1))) $$,
  'P0001', 'creneau_invalide',
  'le délai minimal de préparation est respecté'
);
update public.stores set lead_time_min = 0 where id = 'e1111111-1111-4111-8111-111111111111';

select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1),
     '{"client":{"prenom":"Lucie","nom":"Fictive","email":"pas-un-courriel","telephone":"+33612345678"}}')) $$,
  'P0001', 'client_invalide',
  'un courriel invalide est refusé'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '09:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1),
     '{"conditions_acceptees":false}')) $$,
  'P0001', 'conditions_requises',
  'les conditions doivent être acceptées'
);

-- Quotas journaliers et annulation ------------------------------------------------

select order_number from public.place_order(tests.commande('c0000000-0000-4000-8000-000000000010', tests.creneau(1, '09:00'), tests.ligne('a4444444-4444-4444-8444-444444444444', 2)));
select is(
  (select total_cents from public.orders where idempotency_key = 'c0000000-0000-4000-8000-000000000010'),
  5600,
  'le prix propre à l''établissement remplace le prix de base'
);
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '10:00'), tests.ligne('a4444444-4444-4444-8444-444444444444', 2))) $$,
  'P0001', 'quota_produit',
  'le quota journalier du produit est respecté'
);

select private.transition_order_status(
  (select id from public.orders where idempotency_key = 'c0000000-0000-4000-8000-000000000010'),
  'cancelled', 'Test', 'merchant'
);
select ok(
  (select booked from public.pickup_slots where store_id = 'e1111111-1111-4111-8111-111111111111' and starts_at = tests.creneau(1, '09:00')) = 0
  and (select reserved from public.product_daily_usage where product_id = 'a4444444-4444-4444-8444-444444444444') = 0,
  'une annulation libère le créneau et le quota'
);
select lives_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(1, '10:00'), tests.ligne('a4444444-4444-4444-8444-444444444444', 2))) $$,
  'le quota libéré est de nouveau commandable'
);

-- Acceptation automatique
update public.businesses set auto_confirm_orders = true where id = 'd1111111-1111-4111-8111-111111111111';
select order_number from public.place_order(tests.commande('c0000000-0000-4000-8000-000000000020', tests.creneau(2, '08:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1)));
select results_eq(
  $$ select o.status::text, count(h.id)::integer
     from public.orders o join public.order_status_history h on h.order_id = o.id
     where o.idempotency_key = 'c0000000-0000-4000-8000-000000000020'
     group by o.status $$,
  $$ values ('confirmed', 2) $$,
  'l''acceptation automatique confirme la commande et l''historise'
);

-- Limite mensuelle de l'offre Starter
insert into public.orders (
  business_id, store_id, order_number, status, payment_mode, customer_first_name, customer_last_name,
  customer_email, customer_phone, subtotal_cents, total_cents
)
select 'd1111111-1111-4111-8111-111111111111', 'e1111111-1111-4111-8111-111111111111', 'REMPLI-' || n, 'new', 'at_pickup',
  'Remplissage', 'Fictif', 'remplissage@example.test', '+33600000000', 0, 0
from generate_series(1, 20 - (
  select count(*)::integer from public.orders
  where business_id = 'd1111111-1111-4111-8111-111111111111' and status <> 'cancelled'
)) as n;

select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(2, '09:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1))) $$,
  'P0001', 'limite_commandes',
  'la 21e commande du mois est refusée sur l''offre Starter'
);

update public.businesses set status = 'onboarding' where id = 'd1111111-1111-4111-8111-111111111111';
select throws_ok(
  $$ select * from public.place_order(tests.commande(gen_random_uuid(), tests.creneau(2, '09:00'), tests.ligne('a5555555-5555-4555-8555-555555555555', 1))) $$,
  'P0001', 'boutique_fermee',
  'une boutique hors ligne ne prend pas de commande'
);

-- Étapes horaires et mise en ligne ---------------------------------------------------

select tests.devenir('74444444-4444-4444-8444-444444444444');
select throws_ok(
  $$ select public.publier_boutique('d3333333-3333-4333-8333-333333333333') $$,
  '42501', 'acces_refuse',
  'un employé ne met pas la boutique en ligne'
);

select tests.devenir('73333333-3333-4333-8333-333333333333');
select throws_ok(
  $$ select public.terminer_etape_horaires('d3333333-3333-4333-8333-333333333333') $$,
  'P0001', 'horaires_requis',
  'l''étape horaires demande au moins une plage de retrait'
);

insert into public.store_hours (business_id, store_id, weekday, kind, opens_at, closes_at)
values ('d3333333-3333-4333-8333-333333333333', 'e3333333-3333-4333-8333-333333333333', 2, 'pickup', '07:00', '13:00');
select public.terminer_etape_horaires('d3333333-3333-4333-8333-333333333333');

select throws_ok(
  $$ select public.publier_boutique('d3333333-3333-4333-8333-333333333333') $$,
  'P0001', 'produit_requis',
  'une boutique sans produit en ligne ne se publie pas'
);

update public.products set status = 'active' where id = 'a6666666-6666-4666-8666-666666666666';
select is(
  public.publier_boutique('d3333333-3333-4333-8333-333333333333'),
  'activation-test',
  'le propriétaire met sa boutique en ligne'
);

select tests.serveur();
select results_eq(
  $$ select status::text, onboarding_step::integer, published_at is not null
     from public.businesses where id = 'd3333333-3333-4333-8333-333333333333' $$,
  $$ values ('published', 5, true) $$,
  'la boutique est publiée et l''onboarding terminé'
);

select * from finish();
rollback;
