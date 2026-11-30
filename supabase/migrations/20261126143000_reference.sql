-- Données de référence, identiques dans tous les environnements.
-- Ce ne sont pas des données clients. Les prix sont modifiables plus tard
-- depuis l'administration, sans changer le code métier.

insert into public.subscription_plans (
  code, name, description, position,
  monthly_price_cents, yearly_price_cents,
  limits, features
) values
  (
    'starter',
    'Starter',
    'Une boutique, 20 commandes par mois, paiement au retrait, créneaux et code QR.',
    1,
    0,
    0,
    '{"max_stores":1,"monthly_order_limit":20}'::jsonb,
    '{"online_payments":false,"pickup_payments":true,"slot_capacity":true,"qr_code":true,"preorders":false,"statistics":false,"per_store_catalog":false}'::jsonb
  ),
  (
    'solo',
    'Solo',
    'Commandes illimitées, paiement en ligne ou au retrait, précommandes et statistiques.',
    2,
    990,
    9900,
    '{"max_stores":1,"monthly_order_limit":null}'::jsonb,
    '{"online_payments":true,"pickup_payments":true,"slot_capacity":true,"qr_code":true,"preorders":true,"statistics":true,"per_store_catalog":false}'::jsonb
  ),
  (
    'multi',
    'Multi',
    'Jusqu''à 5 établissements, catalogues indépendants et statistiques globales.',
    3,
    1990,
    19900,
    '{"max_stores":5,"monthly_order_limit":null}'::jsonb,
    '{"online_payments":true,"pickup_payments":true,"slot_capacity":true,"qr_code":true,"preorders":true,"statistics":true,"per_store_catalog":true}'::jsonb
  );

insert into private.fraud_rules (code, weight, params) values
  ('SIREN_ALREADY_TRIALED', 0, '{"absolute":true}'::jsonb),
  ('SIRET_INACTIVE', 0, '{"manual_review":true}'::jsonb),
  ('SIRET_NOT_FOUND', 0, '{"manual_review":true}'::jsonb),
  ('PHONE_SEEN_ON_TRIAL', 40, '{}'::jsonb),
  ('EMAIL_SEEN_ON_TRIAL', 40, '{}'::jsonb),
  ('CARD_SEEN', 40, '{}'::jsonb),
  ('ADDRESS_MATCH', 30, '{}'::jsonb),
  ('DEVICE_SEEN', 25, '{}'::jsonb),
  ('DISPOSABLE_EMAIL', 20, '{}'::jsonb),
  ('SIGNUP_VELOCITY', 15, '{}'::jsonb),
  ('IP_VELOCITY', 10, '{"ip_signal":true}'::jsonb),
  ('APE_NOT_FOOD', 5, '{}'::jsonb);

insert into private.fraud_thresholds (decision, min_score) values
  ('approved', 0),
  ('extra_verification', 30),
  ('manual_review', 60),
  ('refused', 90);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-media',
  'business-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
);

create policy medias_lecture on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'business-media');

create policy medias_ecriture on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'business-media'
    and (storage.foldername(name))[1] = 'businesses'
    and (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    and private.is_member(((storage.foldername(name))[2])::uuid)
  );

create policy medias_modification on storage.objects
  for update to authenticated
  using (
    bucket_id = 'business-media'
    and (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    and private.is_member(((storage.foldername(name))[2])::uuid)
  )
  with check (
    bucket_id = 'business-media'
    and (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    and private.is_member(((storage.foldername(name))[2])::uuid)
  );

create policy medias_suppression on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'business-media'
    and (storage.foldername(name))[1] = 'businesses'
    and (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$'
    and private.is_member(((storage.foldername(name))[2])::uuid)
  );
