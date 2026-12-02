# Sweet Link — Schéma de base de données

> Esquisse validée en Phase 1, implémentée en Phase 2 dans `supabase/migrations/`.
> Les écarts de mise en œuvre sont au §7. Ils ne changent pas le modèle produit.
> Conventions : `uuid` (`gen_random_uuid()`), `timestamptz`, montants en centimes `integer`, `created_at` / `updated_at` sur toutes les tables, enums Postgres, `citext` pour emails et slugs.

## 1. Vue d'ensemble

```
auth.users ─1:1─ profiles
     └─ business_members ─┬─ businesses ─┬─ stores ─┬─ store_hours
                          │              │          ├─ pickup_exceptions
                          │              │          └─ pickup_slots
                          │              ├─ product_categories ─ products ─┬─ product_images
                          │              │                                 ├─ product_options ─ product_option_values
                          │              │                                 └─ product_store_availability (× stores)
                          │              ├─ orders ─┬─ order_items
                          │              │          ├─ order_status_history
                          │              │          └─ payments
                          │              ├─ campaigns ─ campaign_items
                          │              ├─ storefront_themes (draft | published)
                          │              ├─ subscriptions ─ subscription_plans (global)
                          │              └─ notifications, audit_logs, support_tickets
catalog_template_categories ─ catalog_template_products   (bibliothèque globale, lecture seule)
platform_admins, stripe_events, rate_limits, incidents      (plateforme)
```

## 2. Tables

### Identité et tenants

```sql
profiles (id uuid pk → auth.users, full_name, phone, created_at)

businesses (
  id, slug citext unique check (slug ~ '^[a-z0-9](-?[a-z0-9])*$') -- + non réservé,
  name, legal_name, description, logo_path, cover_path,
  siret char(14), siren char(9),        -- siren issu de l'API Sirene, NON unique (un 2e compte reste possible, sans essai)
  siret_verified_at, address_line, postal_code, city,
  phone, contact_email, instagram_handle, website_url,
  status business_status ('onboarding','published','suspended','closed'),
  onboarding_step smallint, published_at,
  online_payment_enabled bool, pickup_payment_enabled bool, auto_confirm_orders bool,
  order_terms text, timezone text default 'Europe/Paris',
  order_seq integer default 0,          -- compteur des numéros de commande
  deleted_at,
  unique (id)                            -- cible des FK composites via (id) ; voir stores
)

business_members (business_id, user_id, role member_role ('owner','manager','staff'), pk(business_id,user_id))
platform_admins  (user_id pk, role ('superadmin','support'), created_at)
```

### Établissements, horaires, créneaux

```sql
stores (
  id, business_id, slug citext, name, address_line, postal_code, city, country default 'FR',
  latitude, longitude, phone, is_active, position,
  siret char(14) null,                   -- doit appartenir au SIREN du business (contrôle serveur + trigger)
  slot_duration_min smallint check (between 5 and 120),
  slot_capacity smallint null,           -- null = illimité
  lead_time_min integer,                 -- délai minimal de préparation
  max_days_ahead smallint default 7,
  unique (business_id, slug), unique (id, business_id)
)

store_hours (
  id, business_id, store_id, weekday smallint check (1..7),
  kind hours_kind ('opening','pickup'), opens_at time, closes_at time check (closes_at > opens_at),
  fk (store_id, business_id) → stores(id, business_id)
)  -- plusieurs plages par jour (coupure du midi)

pickup_exceptions (
  id, business_id, store_id, date date, kind ('closed','custom_hours'),
  opens_at, closes_at, reason text,      -- « Jour férié », « Congés »…
  unique (store_id, date, opens_at)
)

pickup_slots (
  id, business_id, store_id, starts_at, ends_at,
  capacity smallint, booked smallint default 0 check (booked between 0 and capacity),
  unique (store_id, starts_at)           -- support de la réservation atomique
)
```

### Catalogue

```sql
catalog_template_categories (key pk, name, position, illustration_id, kind)
catalog_template_products (
  key pk, category_key, name, description, demo_price_cents,   -- prix FICTIF de démonstration
  illustration_id, allergens allergen[], options_template jsonb, is_customizable
)

product_categories (
  id, business_id, name, position, kind ('standard','limited_edition','special_orders'),
  is_visible, illustration_id, template_key, unique (id, business_id)
)

products (
  id, business_id, category_id, name, description,
  base_price_cents integer check (>= 0),
  status product_status ('draft','active','inactive','archived'),
  needs_review bool,                     -- importé de la bibliothèque, prix non validé
  template_key, illustration_id,
  image_mode ('auto','illustration','photo'),
  allergens allergen[],                  -- 14 allergènes réglementaires (INCO)
  allergen_note text, max_per_order smallint, is_featured bool, position,
  unique (id, business_id),
  check (status <> 'active' or needs_review = false)   -- impossible de publier un prix non validé
)

product_images (id, business_id, product_id, storage_path, width, height, alt, position, is_primary)
  -- index unique partiel : un seul is_primary par produit

product_options (id, business_id, product_id, name, type ('single','multiple','text'),
                 is_required, min_select, max_select, max_length, position)
product_option_values (id, business_id, option_id, label, price_delta_cents, is_available, position)

product_store_availability (
  product_id, store_id, business_id,
  is_available bool, price_override_cents integer null,
  daily_quota smallint null,             -- null = illimité
  pk (product_id, store_id),
  fk (product_id, business_id) → products, fk (store_id, business_id) → stores
)

product_daily_usage (product_id, store_id, business_id, pickup_date, reserved smallint,
                     pk (product_id, store_id, pickup_date))
```

### Commandes et paiements

```sql
orders (
  id, business_id, store_id, order_number text,       -- ex. « DUP-0042 », unique par business
  public_token uuid unique,                           -- accès à la page de confirmation
  idempotency_key uuid, unique (business_id, idempotency_key),
  status order_status ('pending_payment','new','confirmed','preparing','ready','picked_up','cancelled','refunded'),
  payment_mode ('online','at_pickup'),
  payment_status ('unpaid','pending','paid','failed','refunded','partially_refunded'),
  customer_first_name, customer_last_name, customer_email citext, customer_phone, customer_comment,
  pickup_slot_id, pickup_starts_at, pickup_ends_at,
  preorder_campaign_id null,
  subtotal_cents, deposit_cents, total_cents, currency default 'EUR',
  terms_version text, terms_accepted_at,
  expires_at,                                        -- pour pending_payment
  anonymized_at,
  fk (store_id, business_id) → stores(id, business_id)
)
-- index : (business_id, pickup_starts_at), (business_id, status, pickup_starts_at), (business_id, created_at)

order_items (id, order_id, business_id, product_id null, preorder_item_id null,
             product_name, unit_price_cents, quantity check (1..99),
             options jsonb,                         -- instantané validé des options choisies
             line_total_cents)

order_status_history (id, order_id, business_id, from_status, to_status,
                      actor_type ('merchant','customer','system','stripe','admin'), actor_user_id, note, created_at)

payments (
  id, business_id, order_id, stripe_account_id,
  checkout_session_id unique, payment_intent_id unique,
  kind ('full','deposit'), amount_cents, refunded_cents default 0,
  status ('pending','succeeded','failed','cancelled','refunded','partially_refunded')
)

stripe_events (id text pk, type, account text, payload jsonb, received_at, processed_at, error)
stripe_accounts (business_id pk, account_id unique, charges_enabled, payouts_enabled, details_submitted)  -- aucune policy publique
```

### Abonnements

```sql
subscription_plans (
  id, code unique ('starter','solo','multi'), name, description, position, is_public, is_active,
  monthly_price_cents, yearly_price_cents,
  stripe_product_id, stripe_monthly_price_id, stripe_yearly_price_id,
  limits jsonb,   -- { max_stores, monthly_order_limit (null = illimité) }
  features jsonb  -- { online_payments, pickup_payments, slot_capacity, qr_code, preorders, statistics, per_store_catalog }
)
-- Valeurs initiales en base (ancienne hypothèse, sans commission). Le modèle de référence
-- est désormais 5,99 € HT/mois + 2 % (docs/VISION.md §2) ; alignement en phase 13 :
--   starter : 0 €,                       max_stores 1, 20 commandes/mois, paiement au retrait, créneaux, QR code
--   solo    : 990 / 9 900 centimes HT,   max_stores 1, illimité, + paiement en ligne, précommandes, statistiques
--   multi   : 1 990 / 19 900 centimes HT, max_stores 5, + catalogues par établissement, statistiques globales
billing_customers (business_id pk, stripe_customer_id unique)
subscriptions (
  id, business_id, plan_id, interval ('month','year') null,
  source ('trial','stripe'),
  status ('trialing','active','past_due','canceled','incomplete','unpaid','expired'),
  stripe_subscription_id unique null,   -- null pour un essai Sweet Link
  trial_ends_at, current_period_end, cancel_at_period_end
)
-- index unique partiel : un seul abonnement « vivant » par business
-- Starter n'a pas de ligne : c'est le repli de private.business_entitlements()
invoices (id, business_id, stripe_invoice_id unique, amount_cents, status, hosted_url, pdf_url, issued_at)
```

### Campagnes (phase 8, remplacent les précommandes)

Moteur unique, `docs/PHASE_08_SPEC.md`. Écriture uniquement par les fonctions `security definer` ; `authenticated` n'a que la lecture.

```sql
campaigns (
  id, business_id, store_id, intent ('unsold','first_buyers','happy_hour'),
  name (1..80), slug citext unique par business (≤ 60), description (≤ 300), illustration_id, cover_path,
  starts_at, ends_at,                       -- fenêtre de commande
  pickup_starts_at, pickup_ends_at,         -- fenêtre de retrait (le créneau doit y tenir)
  orders_limit null (1..10000), orders_reserved default 0 check (≤ orders_limit),
  deposit_type, deposit_value,              -- refusé par place_order tant que le paiement en ligne n'existe pas
  status ('draft','published','archived'), published_at, closed_at
)
campaign_items (id, campaign_id, business_id, product_id, unique (campaign_id, product_id),
                price_cents < reference_price_cents, reference_price_cents,
                quantity_limit null (1..9999), quantity_reserved, max_per_order null)
orders.campaign_id null, orders.cancel_reason null ('merchant','no_show','customer','payment_expired','other')
order_items.campaign_item_id null, order_items.regular_unit_price_cents (≥ unit_price_cents)
```

- Une campagne publiée est figée (S3) : on la clôture (`closed_at`) puis on en crée une autre.
- Stock physique (S5) : `product_daily_usage` compte toutes les pièces, en offre ou non, sous `daily_quota`. `quantity_limit` ne plafonne que les pièces vendues au prix de l'offre.
- Droit modulaire (S8) : `subscription_plans.features.campaigns` ; `false` pour Starter.

### Apparence

```sql
storefront_themes (
  business_id, kind ('draft','published'), pk (business_id, kind),
  config jsonb,                -- validé par Zod (themes/schema.ts) à l'écriture ET à la lecture
  schema_version smallint, updated_at, updated_by
)
```

L'anon ne lit que `kind = 'published'`. Publier copie le brouillon et applique l'ordre des catégories en une transaction.

### Plateforme, conformité, support

```sql
notifications (id, business_id, order_id null, recipient_type ('customer','merchant','admin'),
               channel ('email','sms','push'), to_address, template, payload jsonb,
               status ('pending','sending','sent','failed','skipped'), attempts, last_error,
               send_after, sent_at, provider_message_id)
audit_logs (id, business_id null, actor_user_id null, actor_type, action, entity, entity_id, metadata jsonb, ip inet, created_at)
rate_limits (key text, window_start timestamptz, count integer, pk (key, window_start))
support_tickets (id, business_id, opened_by, subject, status ('open','pending','closed'), priority)
support_messages (id, ticket_id, author_user_id, body, created_at)
incidents (id, title, severity, status, started_at, resolved_at, description)
```

### Essais et antifraude (schéma `private`, non exposé)

`trial_registry`, `trial_applications`, `fraud_rules`, `fraud_thresholds`, `fraud_signals`, `identity_fingerprints`, `phone_verifications`, `sirene_lookups`, `security_events`. Définitions complètes dans `docs/TRIALS_AND_ANTIFRAUD.md` §4 et §11. Aucune de ces tables n'a de clé étrangère vers `businesses` : la suppression d'un compte ne les atteint jamais.

## 3. Politiques RLS (principes)

| Table(s) | anon | membre (staff) | membre (manager/owner) | admin plateforme |
|---|---|---|---|---|
| businesses | lecture si `published` | lecture | owner : écriture | via service role |
| stores, store_hours, pickup_exceptions | lecture si business publié et store actif | lecture | écriture | — |
| products, categories, images, options, availability | lecture si `active` / visible et business publié | lecture | écriture | — |
| storefront_themes | lecture `published` | lecture | écriture `draft` | — |
| orders, order_items, history, payments | **aucun** | lecture seule ; le statut passe par `transition_order_status` | tout | — |
| subscriptions, invoices | aucun | — | owner : lecture | — |
| stripe_accounts, billing_customers, stripe_events, rate_limits | aucun | aucun | aucun | service role uniquement |
| catalog_template_* | lecture | lecture | lecture | — |

- Les écritures de commande ne passent jamais par la RLS anon. `private.place_order` est exécutée par le serveur (`revoke execute … from anon, authenticated`).
- Les changements de statut passent par `private.transition_order_status(order_id, to_status, note)`, qui vérifie l'appartenance et la matrice de transitions.
- Storage `business-media` : `insert/update/delete` si `private.is_member((storage.foldername(name))[2]::uuid)`.

## 4. Fonctions SQL clés

| Fonction | Rôle |
|---|---|
| `private.place_order(payload jsonb)` | Transaction complète de commande (voir ARCHITECTURE §6.1) |
| `private.release_order_reservations(order_id)` | Libère créneau, quotas et précommande (annulation/expiration) |
| `private.transition_order_status(...)` | Matrice de transitions + historique. L'annulation libère le créneau. Elle n'écrit pas de notification et ne change pas `payment_status` |
| `private.business_entitlements(business_id)` | Droits effectifs : abonnement Stripe actif, sinon essai en cours (`now() < trial_ends_at`), sinon Starter |
| `private.grant_trial(business_id, granted_by)` | Attribution atomique de l'essai (unicité SIREN) + création de l'abonnement d'essai |
| `private.evaluate_trial_application(application_id)` | Calcul du score à partir des règles en base et décision |
| `private.check_rate_limit(key, max, window)` | Limitation des requêtes sensibles |
| `public.import_catalog_template(business_id)` | Copie toute la bibliothèque (`status='draft'`, `needs_review=true`), idempotente, `security invoker` |
| `private.publish_storefront_theme(business_id)` | Brouillon → publié |
| `private.anonymize_old_orders()` (pg_cron) | Anonymisation des données client après la durée de conservation |

## 5. Tests de sécurité prévus (pgTAP)

- Le commerçant A ne peut lire, modifier ni supprimer **aucune** ligne du commerçant B, testé table par table.
- A ne peut pas créer une disponibilité pointant vers un établissement de B (rejet par les FK composites).
- L'anon ne lit ni commande, ni brouillon de thème, ni produit `draft`, ni boutique non publiée.
- `staff` ne modifie ni prix ni horaires.
- Concurrence : 20 `place_order` parallèles sur un créneau de capacité 5 donnent 5 succès et 15 refus.
- Un prix modifié par le client est ignoré : le total est recalculé depuis la base.
- Quota Starter : la 21e commande du mois est refusée côté serveur.
- Essais : voir `docs/TRIALS_AND_ANTIFRAUD.md` §12 (suppression puis recréation de compte, inscriptions simultanées, établissements partageant un SIREN).

## 6. Conservation des données (à valider par un juriste)

- Données client des commandes : anonymisation proposée 3 ans après la dernière commande (nom, email, téléphone, commentaire). Les montants et lignes restent conservés pour les obligations comptables du commerçant.
- Suppression de compte commerçant : désactivation immédiate de la boutique, export proposé, puis purge différée (30 jours) hors données à conserver légalement.
- Export RGPD : archive JSON/CSV générée dans un bucket privé, lien signé temporaire.

## 7. Mise en œuvre (phase 2)

Migrations, dans l'ordre :

| Fichier | Contenu |
|---|---|
| `20261126140000_schema.sql` | Extensions, schéma `private`, enums, tables publiques, vue `business_public`, déclencheurs |
| `20261126141000_private.sql` | Tables antifraude, compteur de commandes, fonctions `security definer` |
| `20261126142000_rls.sql` | RLS forcé, politiques, retraits puis droits explicites |
| `20261126143000_reference.sql` | Offres, règles de score, seuils, bucket `business-media` |
| `20261126144000_pgtap.sql` | Extension de test, dans le schéma `extensions` |

Écarts par rapport à l'esquisse ci-dessus :

- SIREN et SIRET : `text` + expression régulière, pas `char(9)` / `char(14)`.
- `product_options.option_type`, pas `type`.
- `private.order_counters` remplace `businesses.order_seq`.
- `rate_limits` est dans `private`, pas dans `public`.
- `platform_admins.role` : `superadmin`, `support`, `fraud_reviewer`.
- Vue `business_public` (`security_invoker = false`) pour la vitrine. L'anonyme n'a aucun droit sur `businesses`.
- `trial_registry` n'a toujours aucune clé étrangère vers `businesses`.

Fonctions présentes : `is_member`, `has_role`, `is_platform_admin`, `is_public_business`, `business_entitlements`, `grant_trial`, `evaluate_trial_application`, `check_rate_limit`, `transition_order_status`.

Fonctions encore absentes, prévues par les phases métier : `publish_storefront_theme`, `anonymize_old_orders`. `seed_business_catalog` est remplacée par `public.import_catalog_template` (phase 5).

### Phase 6 — `20261129100000_commandes.sql`

| Fonction | Droits | Rôle |
|---|---|---|
| `private.grille_creneaux(store, date)` | interne | Créneaux d'un jour dans le fuseau de la boutique ; fermeture = jour vide, horaires exceptionnels = remplacent la semaine |
| `public.creneaux_disponibles(store)` | `anon`, `authenticated` | Créneaux réservables avec places restantes (`null` si capacité illimitée), boutique publiée ou membre |
| `private.place_order(payload)` / `public.place_order` | `service_role` uniquement | Transaction de commande complète ; erreurs `P0001` nommées (`creneau_complet`, `produit_indisponible`, `limite_commandes`…) |
| `private.release_order_reservations(order)` | interne | Décrémente créneau et quotas journaliers, jamais sous zéro |
| `private.transition_order_status` | inchangée + libération | Appelle la libération au passage à `cancelled` |
| `public.commande_publique(token)` | `anon`, `authenticated` | Suivi par jeton : numéro, statut, prénom, retrait, lignes, total ; ni email, ni téléphone, ni nom |
| `public.terminer_etape_horaires(business)` | propriétaire | Étape 4 → 5 si au moins une plage de retrait |
| `public.publier_boutique(business)` | propriétaire | `onboarding` → `published` si étape 5, horaires et un produit en ligne ; renvoie le slug |

Écarts : `place_order` reçoit `business_id` et `store_id` de la Server Action, qui les relit par le slug ; le client n'en fournit aucun. Le numéro de commande est le préfixe du slug en trois lettres majuscules suivi du compteur (`BOU-0001`). `product_daily_usage` est mis à jour pour chaque ligne, avec ou sans quota.

Les enveloppes publiques de `grant_trial`, `evaluate_trial_application` et `check_rate_limit` ne sont exécutables que par `service_role`. `transition_order_status` et `business_entitlements` sont aussi ouvertes au rôle `authenticated`. Un membre qui appelle la transition est forcé au rôle d'acteur `merchant`.

### Phase 8 — `20261201100000_campagnes.sql`

Renomme `preorder_campaigns` / `preorder_items` en `campaigns` / `campaign_items` (contraintes, index et déclencheurs compris) et supprime `preorder_campaign_stores`.

| Fonction | Droits | Rôle |
|---|---|---|
| `private.place_order(payload)` | `service_role` | Champ facultatif `campagne`. Prix de l'offre = `least(prix offre + suppléments, prix habituel)`, recalculé en base. Verrous dans un ordre fixe : idempotence, quota mensuel, téléphone + campagne, créneau, campagne, articles, quotas journaliers |
| `private.release_order_reservations(order)` | interne | Même ordre : créneau, campagne, articles, quotas journaliers |
| `private.transition_order_status(…, reason)` | interne | 5e paramètre `reason` (défaut : `merchant` pour le commerçant, `other` sinon). L'enveloppe publique à 4 paramètres est inchangée |
| `public.marquer_absent(order)` | membre | Annule avec `no_show`, du début du créneau à 48 h après sa fin, depuis `confirmed`, `preparing` ou `ready` |
| `public.enregistrer_campagne(payload)` | owner, manager | Crée ou remplace un brouillon et ses articles ; slug unique ; refuse une campagne publiée (`campagne_figee`) |
| `public.publier_campagne(id)` | owner, manager | Boutique publiée, droit `campaigns`, au moins un article, limite obligatoire selon l'intention, prix de référence relus, contrôle `stock_insuffisant` pour un retrait sur un seul jour |
| `public.cloturer_campagne(id)` / `public.archiver_campagne(id)` | owner, manager | Clôture immédiate ; archivage d'une campagne close ou terminée, suppression d'un brouillon |
| `private.droit_campagnes(business)` / `private.offre_campagnes(plan)` | `service_role` | Lecture du droit `campaigns` |

Un déclencheur remplit `regular_unit_price_cents` avec le prix appliqué quand il n'est pas fourni, pour les insertions directes (tests, reprises).

Erreurs nommées ajoutées : `offre_inactive`, `offre_indisponible`, `offre_epuisee`, `offre_deja_utilisee`, `creneau_hors_offre`, `campagne_figee`, `campagne_invalide`, `campagne_en_cours`, `stock_insuffisant`, `absence_impossible`.

### Phase 9 — `20261202100000_suivi_campagnes.sql`

Aucune table ni écriture nouvelle. Deux lectures pour l'espace commerçant :

| Fonction | Droits | Rôle |
|---|---|---|
| `public.droit_campagnes(business)` | `authenticated` | Vrai si l'appelant est membre et que l'offre comprend les campagnes (essai, Solo, Multi). Faux pour un non-membre |
| `public.bilans_campagnes(business)` | `authenticated`, `security invoker` | Carte de suivi par campagne (`docs/VISION.md` §3) : commandes et pièces via l'offre, montant commandé, montant retiré (`picked_up`), remise accordée, annulations dont absences. Seules les lignes avec `campaign_item_id` comptent ; les commandes `cancelled` et `refunded` sortent des ventes. La RLS de l'appelant s'applique : un autre commerçant obtient zéro ligne |

Tests : `supabase/tests/database/08_marketing.sql` (un cas par intention, carte de suivi, panier mixte, isolation).

`supabase/seed.sql` ne contient aucune entreprise fictive. Les seules données insérées par les migrations sont les offres, les règles antifraude, les seuils et les slugs réservés.
