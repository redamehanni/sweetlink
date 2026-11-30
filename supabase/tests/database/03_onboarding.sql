begin;

create extension if not exists pgtap with schema extensions;
set search_path to public, extensions, private, tests, pg_catalog;

select plan(46);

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

grant usage on schema tests to authenticated;
grant execute on all functions in schema tests to authenticated;

-- Fonctions réservées au serveur ------------------------------------------

select ok(
  not has_function_privilege('authenticated', 'public.create_business_for_owner(uuid,text,text,text,boolean,text,text,text,text,text,text,text,text,text,text)', 'execute')
  and not has_function_privilege('anon', 'public.create_business_for_owner(uuid,text,text,text,boolean,text,text,text,text,text,text,text,text,text,text)', 'execute'),
  'la création d''entreprise n''est pas appelable depuis le navigateur'
);
select ok(
  not has_function_privilege('authenticated', 'public.request_trial(uuid,uuid,text,text,text,text,text,text,text,boolean)', 'execute'),
  'la demande d''essai n''est pas appelable depuis le navigateur'
);
select ok(
  not has_function_privilege('authenticated', 'public.issue_phone_code(uuid,text,text,text,integer)', 'execute')
  and not has_function_privilege('authenticated', 'public.phone_code_attempt(uuid)', 'execute')
  and not has_function_privilege('authenticated', 'public.confirm_phone_code(uuid,uuid,text)', 'execute'),
  'les fonctions de code SMS ne sont pas appelables depuis le navigateur'
);
select ok(
  not has_function_privilege('authenticated', 'public.log_security_event(text,uuid,uuid,text,text,jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'public.sirene_cache_get(text,interval)', 'execute'),
  'le journal de sécurité et le cache Sirene ne sont pas appelables depuis le navigateur'
);
select ok(
  has_function_privilege('authenticated', 'public.my_trial_status(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.my_trial_status(uuid)', 'execute'),
  'le statut d''essai est lisible par un utilisateur connecté, pas par un visiteur'
);

-- Profils créés à l'inscription -------------------------------------------

insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '51111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated',
   'alice@example.test', now(), '{"full_name":"Alice Test","mobile":"+33612345678"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '52222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated',
   'bruno@example.test', null, '{"full_name":"Bruno Test","mobile":"pas un numero"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '53333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated',
   'chloe@example.test', now(), '{"full_name":"Chloé Test"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '54444444-4444-4444-8444-444444444444', 'authenticated', 'authenticated',
   'david@example.test', now(), '{"full_name":"David Test"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '55555555-5555-4555-8555-555555555555', 'authenticated', 'authenticated',
   'emma@example.test', now(), '{"full_name":"Emma Test"}', now(), now());

select is(
  (select phone from public.profiles where id = '51111111-1111-4111-8111-111111111111'),
  '+33612345678',
  'le mobile saisi à l''inscription est conservé'
);
select is(
  (select phone_verified_at from public.profiles where id = '51111111-1111-4111-8111-111111111111'),
  null,
  'il n''est pas considéré comme vérifié'
);
select is(
  (select phone from public.profiles where id = '52222222-2222-4222-8222-222222222222'),
  null,
  'un mobile mal formé est ignoré'
);

select tests.devenir('51111111-1111-4111-8111-111111111111');
select throws_ok(
  $$ update public.profiles set phone_verified_at = now() where id = '51111111-1111-4111-8111-111111111111' $$,
  '42501',
  'permission denied for table profiles',
  'un utilisateur ne peut pas se déclarer vérifié'
);
select lives_ok(
  $$ update public.profiles set full_name = 'Alice Modifiée' where id = '51111111-1111-4111-8111-111111111111' $$,
  'un utilisateur peut modifier son nom'
);
select tests.revenir();

-- Codes SMS ---------------------------------------------------------------

select is(
  (select status from private.issue_phone_code('51111111-1111-4111-8111-111111111111', 'tel-a', 'chiffre-a', 'code-a', 100)),
  'ok',
  'un premier code est émis'
);
select is(
  (select status from private.issue_phone_code('51111111-1111-4111-8111-111111111111', 'tel-a', 'chiffre-a', 'code-b', 100)),
  'cooldown',
  'un second envoi dans la minute est refusé'
);

update private.phone_verifications
set created_at = created_at - interval '2 minutes'
where user_id = '51111111-1111-4111-8111-111111111111';

select is(
  (select status from private.issue_phone_code('51111111-1111-4111-8111-111111111111', 'tel-a', 'chiffre-a', 'code-c', 100)),
  'ok',
  'un nouvel envoi est possible après une minute'
);
select is(
  (select count(*) from private.phone_verifications
   where user_id = '51111111-1111-4111-8111-111111111111' and expires_at > now()),
  1::bigint,
  'le nouveau code invalide le précédent'
);
select is(
  (select code_hmac from private.phone_code_attempt('51111111-1111-4111-8111-111111111111')),
  'code-c',
  'la tentative porte sur le dernier code'
);

select private.phone_code_attempt('51111111-1111-4111-8111-111111111111');
select private.phone_code_attempt('51111111-1111-4111-8111-111111111111');
select private.phone_code_attempt('51111111-1111-4111-8111-111111111111');
select private.phone_code_attempt('51111111-1111-4111-8111-111111111111');

select is(
  (select status from private.phone_code_attempt('51111111-1111-4111-8111-111111111111')),
  'locked',
  'le code est bloqué après cinq tentatives'
);

update private.phone_verifications
set created_at = created_at - interval '2 minutes'
where user_id = '51111111-1111-4111-8111-111111111111';
select private.issue_phone_code('51111111-1111-4111-8111-111111111111', 'tel-a', 'chiffre-a', 'code-d', 100);

update private.phone_verifications
set expires_at = now() - interval '1 second'
where code_hmac = 'code-d';

select is(
  (select status from private.phone_code_attempt('51111111-1111-4111-8111-111111111111')),
  'expired',
  'un code expiré est refusé'
);
select throws_ok(
  $$ select private.confirm_phone_code(
       (select id from private.phone_verifications where code_hmac = 'code-d'),
       '51111111-1111-4111-8111-111111111111', '+33612345678') $$,
  'P0001',
  'code_expire',
  'un code expiré ne vérifie pas le mobile'
);

update private.phone_verifications
set created_at = now() - interval '2 hours'
where user_id = '51111111-1111-4111-8111-111111111111';
select private.issue_phone_code('51111111-1111-4111-8111-111111111111', 'tel-a', 'chiffre-a', 'code-e', 100);

select lives_ok(
  $$ select private.confirm_phone_code(
       (select id from private.phone_verifications where code_hmac = 'code-e'),
       '51111111-1111-4111-8111-111111111111', '+33612345678') $$,
  'un code valide vérifie le mobile'
);
select isnt(
  (select phone_verified_at from public.profiles where id = '51111111-1111-4111-8111-111111111111'),
  null,
  'le mobile est marqué vérifié'
);
select throws_ok(
  $$ select private.confirm_phone_code(
       (select id from private.phone_verifications where code_hmac = 'code-e'),
       '51111111-1111-4111-8111-111111111111', '+33612345678') $$,
  'P0001',
  'code_expire',
  'un code ne sert qu''une fois'
);

insert into private.phone_verifications (user_id, phone_hmac, code_hmac, expires_at, created_at)
select '53333333-3333-4333-8333-333333333333', 'tel-pompe', 'x', now(), now() - interval '10 minutes'
from generate_series(1, 3);

select is(
  (select status from private.issue_phone_code('53333333-3333-4333-8333-333333333333', 'tel-pompe', null, 'y', 100)),
  'phone_hour',
  'un même numéro ne reçoit pas plus de trois codes par heure'
);

-- Création d'entreprise ---------------------------------------------------

update public.profiles set phone_verified_at = now(), phone = '+33600000003' where id = '53333333-3333-4333-8333-333333333333';
update public.profiles set phone_verified_at = now(), phone = '+33600000004' where id = '54444444-4444-4444-8444-444444444444';
update public.profiles set phone_verified_at = now(), phone = '+33600000005' where id = '55555555-5555-4555-8555-555555555555';

select throws_ok(
  $$ select private.create_business_for_owner('52222222-2222-4222-8222-222222222222', 'Chez Bruno', 'chez-bruno',
       '90000000100018', true, null, null, null, null, null, null, null, null, null, null) $$,
  'P0001',
  'email_non_confirme',
  'pas d''entreprise sans email confirmé'
);

update public.profiles set phone_verified_at = null where id = '55555555-5555-4555-8555-555555555555';
select throws_ok(
  $$ select private.create_business_for_owner('55555555-5555-4555-8555-555555555555', 'Chez Emma', 'chez-emma',
       '90000000200016', true, null, null, null, null, null, null, null, null, null, null) $$,
  'P0001',
  'mobile_non_verifie',
  'pas d''entreprise sans mobile vérifié'
);
update public.profiles set phone_verified_at = now() where id = '55555555-5555-4555-8555-555555555555';

create temporary table ids (nom text primary key, id uuid);
grant select on ids to authenticated;

insert into ids values ('alice', private.create_business_for_owner(
  '51111111-1111-4111-8111-111111111111', 'Fournil Test', 'fournil-test',
  '90000000100018', true, 'FOURNIL TEST SARL', '10.71C', '1 rue du Test', '69001', 'Lyon',
  null, 'alice@example.test', '', null, null));

select is(
  (select role::text from public.business_members
   where business_id = (select id from ids where nom = 'alice') and user_id = '51111111-1111-4111-8111-111111111111'),
  'owner',
  'le créateur devient propriétaire'
);
select is(
  (select count(*) from public.stores where business_id = (select id from ids where nom = 'alice')),
  1::bigint,
  'un premier établissement est créé'
);
select is(
  (select siren from public.businesses where id = (select id from ids where nom = 'alice')),
  '900000001',
  'le SIREN vient du SIRET'
);
select throws_ok(
  $$ select private.create_business_for_owner('51111111-1111-4111-8111-111111111111', 'Autre', 'autre',
       '90000000100018', true, null, null, null, null, null, null, null, null, null, null) $$,
  'P0001',
  'deja_membre',
  'un utilisateur ne crée pas une seconde entreprise par ce chemin'
);

insert into ids values ('chloe', private.create_business_for_owner(
  '53333333-3333-4333-8333-333333333333', 'Fournil Test', 'fournil-test',
  '90000000100018', true, null, '10.71C', null, null, null, null, null, '', null, null));

select is(
  (select slug::text from public.businesses where id = (select id from ids where nom = 'chloe')),
  'fournil-test-2',
  'un nom déjà pris reçoit un suffixe'
);

insert into ids values ('david', private.create_business_for_owner(
  '54444444-4444-4444-8444-444444444444', 'Admin', 'admin',
  '90000000300014', false, null, null, null, null, null, null, null, '', null, null));

select is(
  (select slug::text from public.businesses where id = (select id from ids where nom = 'david')),
  'admin-2',
  'un slug réservé n''est jamais attribué'
);

select tests.devenir('51111111-1111-4111-8111-111111111111');
select throws_ok(
  format($$ update public.businesses set siret_verified_at = now(), siren = '111111111' where id = %L $$, (select id from ids where nom = 'alice')),
  '42501',
  'permission denied for table businesses',
  'le propriétaire ne modifie ni le SIREN ni la vérification'
);
select throws_ok(
  format($$ update public.businesses set status = 'published' where id = %L $$, (select id from ids where nom = 'alice')),
  '42501',
  'permission denied for table businesses',
  'le propriétaire ne publie pas sa boutique en contournant le serveur'
);
select lives_ok(
  format($$ update public.businesses set description = 'Pain au levain' where id = %L $$, (select id from ids where nom = 'alice')),
  'le propriétaire modifie sa description'
);
select tests.revenir();

-- Demandes d'essai --------------------------------------------------------

select is(
  (select decision::text from private.request_trial(
     (select id from ids where nom = 'alice'), '51111111-1111-4111-8111-111111111111', 'active', '10.71C',
     'mail-a', 'tel-a', 'app-a', 'ip-a', 'adr-a', false)),
  'approved',
  'une demande propre obtient l''essai'
);
select is(
  (select plan_code from private.business_entitlements((select id from ids where nom = 'alice'))),
  'solo',
  'l''essai donne les droits Solo'
);
select is(
  (select count(*) from private.identity_fingerprints where business_id = (select id from ids where nom = 'alice')),
  5::bigint,
  'les empreintes de l''essai sont enregistrées'
);
select is(
  (select decision::text from private.request_trial(
     (select id from ids where nom = 'alice'), '51111111-1111-4111-8111-111111111111', 'active', '10.71C',
     'mail-a', 'tel-a', 'app-a', 'ip-a', 'adr-a', false)),
  'approved',
  'redemander renvoie la décision existante sans second essai'
);

select is(
  (select decision::text from private.request_trial(
     (select id from ids where nom = 'chloe'), '53333333-3333-4333-8333-333333333333', 'active', '10.71C',
     'mail-c', 'tel-c', 'app-c', 'ip-c', 'adr-c', false)),
  'refused',
  'un second compte avec le même SIREN n''obtient pas d''essai'
);

select is(
  (select decision::text from private.request_trial(
     (select id from ids where nom = 'david'), '54444444-4444-4444-8444-444444444444', 'unavailable', null,
     'mail-d', 'tel-a', 'app-d', 'ip-d', 'adr-d', false)),
  'pending',
  'Sirene indisponible : la demande reste en attente, jamais acceptée par défaut'
);
select is(
  (select plan_code from private.business_entitlements((select id from ids where nom = 'david'))),
  'starter',
  'en attente, la boutique fonctionne en Starter'
);
select is(
  (select decision::text from private.request_trial(
     (select id from ids where nom = 'david'), '54444444-4444-4444-8444-444444444444', 'active', '10.71C',
     'mail-d', 'tel-a', 'app-d', 'ip-d', 'adr-d', false)),
  'extra_verification',
  'un mobile déjà utilisé pour un essai demande une vérification supplémentaire'
);
select isnt(
  (select siret_verified_at from public.businesses where id = (select id from ids where nom = 'david')),
  null,
  'la vérification Sirene réussie est enregistrée'
);

-- Visibilité côté commerçant ----------------------------------------------

select tests.devenir('54444444-4444-4444-8444-444444444444');
select is(
  (select decision::text from public.my_trial_status((select id from ids where nom = 'david'))),
  'extra_verification',
  'le propriétaire voit le statut de sa demande'
);
select throws_ok(
  format($$ select * from public.my_trial_status(%L) $$, (select id from ids where nom = 'alice')),
  'P0001',
  'acces_refuse',
  'il ne voit pas la demande d''une autre entreprise'
);
select isnt(
  public.contest_trial_decision((select id from ids where nom = 'david'), 'Mon numéro appartenait à mon ancien employeur.'),
  null,
  'il peut contester la décision'
);
select tests.revenir();

select tests.devenir('51111111-1111-4111-8111-111111111111');
select throws_ok(
  format($$ select public.contest_trial_decision(%L, 'Je conteste sans raison valable.') $$, (select id from ids where nom = 'alice')),
  'P0001',
  'contestation_impossible',
  'une décision favorable ne se conteste pas'
);
select tests.revenir();

select * from finish();
rollback;
