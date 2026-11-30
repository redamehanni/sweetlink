begin;

create extension if not exists pgtap with schema extensions;
set search_path to public, extensions, private, tests, pg_catalog;

select plan(15);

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

insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at)
values (
  '00000000-0000-0000-0000-000000000000',
  '44444444-4444-4444-8444-444444444444',
  'authenticated', 'authenticated', 'essai@example.test', now(), now()
);

insert into public.businesses (id, slug, name, siren) values
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'boulangerie-c', 'Boulangerie C', '732829320');

insert into public.business_members (business_id, user_id, role) values
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '44444444-4444-4444-8444-444444444444', 'owner');

select isnt(
  private.grant_trial('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'automatic'),
  null,
  'le premier essai est accordé'
);

select throws_ok(
  $$ select private.grant_trial('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'automatic') $$,
  'P0001',
  'essai_deja_accorde',
  'un second essai pour le même SIREN est refusé'
);

select is(
  (select plan_code from private.business_entitlements('cccccccc-cccc-4ccc-8ccc-cccccccccccc')),
  'solo',
  'pendant l''essai, les droits sont ceux de Solo'
);

update public.subscriptions
set trial_ends_at = now() - interval '1 minute'
where business_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

update private.trial_registry
set trial_started_at = now() - interval '31 days',
    trial_ends_at = now() - interval '1 minute'
where siren = '732829320';

select is(
  (select plan_code from private.business_entitlements('cccccccc-cccc-4ccc-8ccc-cccccccccccc')),
  'starter',
  'après l''heure de fin, les droits redeviennent Starter sans tâche planifiée'
);

delete from public.subscriptions where business_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
delete from public.business_members where business_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
delete from public.businesses where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

select is(
  (select count(*) from private.trial_registry where siren = '732829320'),
  1::bigint,
  'supprimer le compte ne supprime pas l''historique de l''essai'
);

insert into public.businesses (id, slug, name, siren) values
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'boulangerie-d', 'Boulangerie D', '732829320');

select throws_ok(
  $$ select private.grant_trial('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'automatic') $$,
  'P0001',
  'essai_deja_accorde',
  'recréer un compte avec le même SIREN ne redonne pas l''essai'
);

select tests.devenir('44444444-4444-4444-8444-444444444444');
select throws_ok(
  $$ select public.grant_trial('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'automatic') $$,
  '42501',
  'permission denied for function grant_trial',
  'un commerçant ne peut pas s''accorder l''essai lui-même'
);
select tests.revenir();

insert into private.trial_applications (id, business_id, siren) values
  ('e1111111-1111-4111-8111-111111111111', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', '999999999');

select is(
  private.evaluate_trial_application('e1111111-1111-4111-8111-111111111111')::text,
  'approved',
  'une demande sans signal est acceptée'
);

insert into private.fraud_signals (application_id, code, weight) values
  ('e1111111-1111-4111-8111-111111111111', 'IP_VELOCITY', 10),
  ('e1111111-1111-4111-8111-111111111111', 'IP_VELOCITY', 10);

select is(
  private.evaluate_trial_application('e1111111-1111-4111-8111-111111111111')::text,
  'approved',
  'des signaux IP seuls ne font pas refuser l''essai'
);
select is(
  (select score from private.trial_applications where id = 'e1111111-1111-4111-8111-111111111111'),
  15,
  'les signaux IP sont plafonnés à 15 points'
);

insert into private.fraud_signals (application_id, code, weight) values
  ('e1111111-1111-4111-8111-111111111111', 'PHONE_SEEN_ON_TRIAL', 40);

select is(
  private.evaluate_trial_application('e1111111-1111-4111-8111-111111111111')::text,
  'extra_verification',
  'un mobile déjà vu demande une vérification supplémentaire'
);

insert into private.trial_applications (id, siren) values
  ('e2222222-2222-4222-8222-222222222222', '732829320');

select is(
  private.evaluate_trial_application('e2222222-2222-4222-8222-222222222222')::text,
  'refused',
  'un SIREN déjà inscrit au registre est refusé'
);

select is(private.check_rate_limit('cle-test-phase-2', 2, interval '1 minute'), true, 'première tentative autorisée');
select is(private.check_rate_limit('cle-test-phase-2', 2, interval '1 minute'), true, 'deuxième tentative autorisée');
select is(private.check_rate_limit('cle-test-phase-2', 2, interval '1 minute'), false, 'troisième tentative refusée');

select * from finish();
rollback;
