# Sweet Link — Architecture

> Document de référence produit/technique. Mis à jour à chaque décision structurante.
> Dernière révision : 30/11/2026 — nouvelle vision et nouveau modèle économique (`docs/VISION.md`).
> Le tableau d'audit du §1 est le constat de la phase 1. L'état réel du code est aux §11 à §19, les règles des campagnes au §6.8.

## 1. Audit de l'existant

| Élément | Constat |
|---|---|
| Code source | Aucun. Dossier vide, pas de dépôt git. |
| Node / npm | Node 24.17, npm 11.13 |
| Docker | Absent → OrbStack retenu pour Supabase local et les tests pgTAP (à installer) |
| Supabase CLI / Stripe CLI | Absents (utilisables via `npx supabase` et `brew install stripe/stripe-cli/stripe`) |

Aucune fonctionnalité existante à préserver : la brique « direction artistique » est intégrée dès le design system plutôt que plaquée a posteriori.

## 2. Stack retenue (versions stables au 26/11/2026)

| Couche | Choix | Version |
|---|---|---|
| Framework | Next.js App Router, React Server Components, Server Actions | next 16.4, react 19.3 |
| Langage | TypeScript strict | 5.x |
| UI | Tailwind CSS v4 (config CSS-first `@theme`), shadcn/ui, Lucide | tailwindcss 4.3 |
| Formulaires | react-hook-form + Zod (schémas partagés client/serveur) | zod 4.x |
| Données | Supabase (Postgres 15+, Auth, Storage, Realtime) | supabase-js 2.119, @supabase/ssr 0.12 |
| Paiements | Stripe Checkout, Stripe Connect, Stripe Billing | stripe 23.x |
| Emails / SMS | Brevo (emails transactionnels, SMTP de Supabase Auth, SMS de vérification) + React Email, derrière l'abstraction `NotificationChannel` | — |
| Vérification entreprise | API Sirene (INSEE) | — |
| Téléphones | libphonenumber-js | — |
| Dates | date-fns + @date-fns/tz (fuseau `Europe/Paris`) | — |
| QR / visuels | `qrcode` (SVG), `next/og` (visuels PNG), `@react-pdf/renderer` (affiche A5) | — |
| Images | react-easy-crop (recadrage), conversion WebP côté client, `next/image` | — |
| Réordonnancement | @dnd-kit | — |
| Graphiques | Recharts (via shadcn charts) | — |
| Tests | Vitest (unitaires), pgTAP (RLS/SQL), Playwright (E2E mobiles) | — |
| Observabilité | Sentry (erreurs), logs structurés, table `audit_logs` | — |
| Hébergement | Vercel (région `cdg1`) + Supabase (région `eu-west-3` Paris) | — |

Points Next.js 16 à respecter : le middleware s'appelle désormais `proxy.ts` ; le cache utilise `"use cache"` / `cacheTag` / `revalidateTag`.

## 3. Les quatre surfaces

Une seule application Next.js, quatre zones séparées par des *route groups* et des layouts dédiés.

| Surface | Préfixe | Accès | Indexation |
|---|---|---|---|
| Site vitrine | `/`, `/tarifs`, `/demo`, `/legal/*` | public | oui |
| Business (commerçant) | `/app/*`, `/onboarding/*` | authentifié + membre du business | **non** |
| Storefront (boutique) | `/[slug]/*` | public | oui (si publiée) |
| Admin Sweet Link | `/admin/*` | `platform_admins` + MFA (AAL2) | **non** |

**Décision : URL par chemin (`sweetlink.fr/boulangerie-dupont`) plutôt que sous-domaine.**
Conséquence : une liste de slugs réservés est imposée en base (`app`, `admin`, `api`, `demo`, `tarifs`, `legal`, `connexion`, `inscription`, `onboarding`, `auth`, `aide`, `blog`…). Les domaines personnalisés pourront être ajoutés plus tard via `proxy.ts` sans casser les URLs.

## 4. Arborescence cible

```
src/
  app/
    (marketing)/            page.tsx, tarifs/, demo/, legal/[doc]/
    (auth)/                 connexion/, inscription/, mot-de-passe-oublie/, auth/callback/, auth/confirm/
    onboarding/             [step]/  (boutique, catalogue, horaires, activation)
    (business)/app/         page.tsx (vue générale), commandes/, produits/, categories/,
                            etablissements/, horaires/, campagnes/, statistiques/,
                            personnaliser/ (+ preview/), partager/ (QR), parametres/, abonnement/
    admin/                  commercants/, abonnements/, commandes/, utilisateurs/, plans/, incidents/, support/
    [slug]/                 page.tsx (choix établissement ou catalogue), [store]/, commande/, commande/[token]/,
                            opengraph-image.tsx
    api/
      stripe/webhook/           (compte plateforme : abonnements)
      stripe/connect-webhook/   (comptes connectés : paiements clients)
      cron/[job]/               (relances notifications, expiration commandes en attente)
      qr/[slug]/                (SVG / PNG / PDF)
    sitemap.ts, robots.ts
  components/
    ui/          primitives shadcn adaptées aux tokens Sweet Link
    brand/       Logo, Sticker, Decoration, EmptyState
    storefront/  composants uniques pilotés par le thème actif
    business/ admin/ marketing/
  features/      logique métier par domaine (orders, slots, catalog, billing, themes…)
    <domaine>/   actions.ts (Server Actions), queries.ts, schemas.ts (Zod), service.ts
  lib/
    supabase/    server.ts (cookies), browser.ts, public.ts (anon sans cookies, cacheable),
                 admin.ts (service role, `server-only`)
    stripe/ email/ errors/ rate-limit/ env.ts (validation Zod des variables d'env)
  themes/        types.ts, fonts.ts, accents.ts, registry.ts, presets/*.ts, schema.ts, resolve.ts
  illustrations/ registry.ts (métadonnées par illustration_id), resolve-visual.ts
public/illustrations/<catégorie>/<illustration_id>.svg
supabase/
  migrations/  seed.sql (catalogue préconfiguré, plans, données démo identifiées)  tests/ (pgTAP)
tests/
  unit/  e2e/
docs/  ARCHITECTURE.md  DATABASE.md  DESIGN_SYSTEM.md
PROGRESS.md  README.md  .env.example
```

## 5. Isolation multi-tenant

Modèle : **base partagée, `business_id` sur chaque ligne métier, RLS Postgres obligatoire**.

1. Toute table métier porte `business_id NOT NULL`. Les tables d'établissement portent aussi `store_id`.
2. **Clés étrangères composites** `(store_id, business_id) → stores(id, business_id)` et `(product_id, business_id) → products(id, business_id)` : la base refuse physiquement une commande, une disponibilité ou un créneau rattaché à l'établissement d'un autre commerçant. C'est la garantie « jamais le mauvais établissement ».
3. Fonctions d'aide `SECURITY DEFINER` dans un schéma `private` non exposé : `private.is_member(business_id)`, `private.has_role(business_id, roles[])`, `private.is_platform_admin()`.
4. Trois clients Supabase côté serveur :
   - **utilisateur** (JWT en cookie) pour le dashboard : la RLS s'applique ;
   - **public** (anon, sans cookie) pour le storefront : ne voit que les données publiées, ce qui le rend cacheable ;
   - **service role** (`server-only`) réservé aux webhooks, crons, création de commande et admin, toujours après vérification explicite.
5. Les données sensibles sont dans des tables séparées sans aucune policy publique (`stripe_accounts`, `billing_customers`, brouillons de thème), car la RLS filtre des lignes, pas des colonnes.
6. Rôles commerçant : `owner` (tout), `manager` (catalogue, commandes, horaires), `staff` (commandes uniquement, pensé pour le comptoir).

## 6. Flux critiques

### 6.1 Passage de commande (storefront)

```
Client → Server Action placeOrder
  1. Zod : forme du panier, coordonnées, créneau, mode de paiement
  2. Rate limit (IP + email) + Turnstile optionnel
  3. RPC SQL private.place_order(...) — une seule transaction :
       - boutique publiée, établissement actif, mode de paiement autorisé
       - droits de l'offre (quota mensuel Starter, paiement en ligne autorisé…)
       - campagne éventuelle : publiée, dans sa fenêtre, même établissement (phase 8, §6.8)
       - prix RECALCULÉS depuis la base (le prix envoyé par le navigateur est ignoré),
         prix d'offre appliqué ligne par ligne et prix habituel conservé
       - options valides et rattachées au produit
       - créneau valide (grille recalculée, délai minimal, exceptions)
       - réservation atomique du créneau, des limites de campagne et des quotas produits
       - numéro de commande, items (instantané nom/prix), historique de statut
  4a. Paiement au retrait → statut `new`, notifications en file
  4b. Paiement en ligne   → statut `pending_payment`, Checkout Session sur le compte connecté,
                            expiration 30 min ; commande visible du commerçant seulement après webhook
```

Clé d'idempotence générée par le navigateur : un double-clic ne crée pas deux commandes.

### 6.2 Réservation atomique des créneaux

Les créneaux sont **calculés** à partir des horaires de retrait (aucun cron de génération). Une ligne `pickup_slots` n'est matérialisée qu'à la première réservation :

```sql
insert into pickup_slots (business_id, store_id, starts_at, ends_at, capacity, booked)
values ($1, $2, $3, $4, $5, 1)
on conflict (store_id, starts_at)
do update set booked = pickup_slots.booked + 1
where pickup_slots.booked < pickup_slots.capacity
returning id;   -- aucune ligne retournée = créneau complet → rollback
```

Postgres sérialise les conflits sur la contrainte unique : 20 commandes simultanées sur un créneau de capacité 5 donnent exactement 5 succès. Ce scénario fera l'objet d'un test de concurrence dédié. Les quotas journaliers par produit utilisent le même mécanisme (`product_daily_usage`). Une annulation ou l'expiration d'un paiement libère la place.

Les créneaux sont calculés en `Europe/Paris` et stockés en `timestamptz`. Des tests couvrent les changements d'heure de mars et d'octobre.

### 6.3 Statuts de commande

```
pending_payment ─(paiement confirmé)→ new ─→ confirmed ─→ preparing ─→ ready ─→ picked_up ─→ refunded
       └─(expiré/échoué)→ cancelled      └──────────── cancelled ←──────────┘        cancelled(payée) → refunded
```

- `pending_payment` est interne et n'apparaît jamais comme « Nouvelle ».
- Les transitions passent par une fonction SQL qui applique la matrice autorisée et écrit `order_status_history`.
- Réglage optionnel « accepter automatiquement » : `new → confirmed` sans action du commerçant.

### 6.4 Paiements clients — Stripe Connect (phase 11, après le pilote)

Le pilote fonctionne avec le paiement au retrait. Connect arrive après, déclenché par un taux d'absences élevé ou la demande des commerçants (`docs/VISION.md` §4).

**Décision : comptes connectés (onboarding hébergé Stripe, tableau de bord Express) + *direct charges*.**
- Le commerçant est le vendeur. L'argent arrive sur **son** compte Stripe : aucun mélange de fonds, aucune détention par Sweet Link.
- Remboursements et litiges sont créés sur le compte connecté depuis le dashboard Sweet Link.
- **Pas d'`application_fee_amount`.** La commission de 2 % existe (D29) mais n'est pas prélevée sur les paiements : elle est facturée par Stripe Billing pour toutes les commandes, quel que soit le mode de paiement (§6.5). Une seule voie évite la double facturation. Les frais Stripe sont prélevés sur le compte du commerçant.
- Une commande en attente de paiement réserve créneau, quotas et limites de campagne. Son expiration appelle la même libération que l'annulation (`release_order_reservations`, motif `payment_expired`).
- Paiement en ligne activable uniquement si `charges_enabled = true` sur le compte connecté.
- Webhooks Connect : `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_failed`, `payment_intent.payment_failed`, `charge.refunded`, `account.updated`.
- Idempotence : chaque événement est d'abord inséré dans `stripe_events` (PK = id d'événement). Un doublon est ignoré et le traitement est transactionnel.
- Réconciliation : un cron vérifie les `pending_payment` dont la session Stripe est terminée sans webhook reçu.
- Le mode test reste la seule configuration tant que le parcours complet n'est pas validé. Un garde-fou `STRIPE_LIVE_ENABLED` bloque le mode live.

### 6.5 Abonnements et commission Sweet Link — Stripe Billing (compte plateforme, phase 13)

Modèle de référence : **5,99 € HT/mois + 2 % sur les commandes réalisées via Sweet Link** (D29). Les valeurs encore en base (`subscription_plans` : Solo 990 / Multi 1 990 centimes) sont celles de l'ancienne hypothèse et seront alignées en phase 13.

- Commission : une ligne par commande dans un registre `commission_lines` (unicité sur `order_id`, période, assiette, taux figé, montant, avoir éventuel), agrégée chaque mois sur la facture Billing (usage mesuré ou ligne de facture). Assiette proposée : commandes non annulées dont le créneau est passé, absences déclarées exclues (`docs/VISION.md` §2.2, à valider).
- Le taux est figé au moment du calcul : un changement de tarif ne modifie jamais une période déjà facturée.
- Encaissement de la commission : moyen de paiement du commerçant enregistré dans Billing (carte ou prélèvement SEPA). Aucun besoin de Connect.

- **Essai gratuit géré par Sweet Link, pas par Stripe** : 30 jours de Solo sans carte, un seul par SIREN, expiration calculée (aucune dépendance à un cron). Détail complet, migrations entre offres et antifraude : `docs/TRIALS_AND_ANTIFRAUD.md`.
- Souscription par Stripe Checkout (`mode=subscription`, mensuel ou annuel). Une souscription prise pendant l'essai démarre à la fin de celui-ci (`trial_end`), sans perdre les jours restants.
- Changement de formule, annulation et historique des factures via le **Stripe Customer Portal** : aucun écran de facturation à maintenir.
- La table `subscriptions` n'est écrite **que** par les webhooks (`customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`).
- Droits calculés en SQL par `private.business_entitlements(business_id)` à partir des limites et fonctionnalités stockées dans `subscription_plans`, et vérifiés côté serveur (création d'établissement, commande, paiement en ligne, précommandes, statistiques). Faire évoluer un tarif ou une limite ne demande aucune modification du code métier.
- Rétrogradation : rien n'est supprimé. Les établissements excédentaires sont désactivés (le commerçant choisit lesquels) et les fonctionnalités sont masquées.
- Tarifs modifiables depuis l'admin. Un prix Stripe étant immuable, la modification crée un nouveau `Price`. Les abonnés existants conservent l'ancien prix sauf migration explicite.

### 6.6 Notifications

- Table `notifications` utilisée comme *outbox* : chaque événement métier insère une ligne dans la même transaction que la commande.
- Envoi immédiat via `after()` (Next.js) et relance par `pg_cron` → `/api/cron/notifications` (le cron Vercel Hobby est trop limité).
- Le canal (`email` | `sms` | `push`) est une colonne. Le SMS n'est qu'une nouvelle implémentation de `NotificationChannel`, hors MVP.
- Dashboard commandes : Supabase Realtime (soumis à la RLS) avec un rafraîchissement de secours toutes les 30 s. Le son s'active via un bouton « Activer le son », car les navigateurs bloquent l'autoplay. *Wake Lock* proposé pour la tablette du comptoir.

### 6.8 Campagnes (phases 8 à 10, livrées)

Spécification détaillée : `docs/PHASE_08_SPEC.md`.

- **Un seul moteur** : `campaigns` et `campaign_items`, issues des tables `preorder_*` inutilisées. Une intention (`unsold`, `first_buyers`, `happy_hour` ; `seasonal` en V2) ne change que les réglages proposés et les contrôles de publication, jamais le chemin de commande.
- **Pas de second checkout** : `place_order` reçoit un identifiant de campagne facultatif et applique tout en base (prix, fenêtres, limites, une commande par téléphone et par campagne).
- **Compteurs atomiques** sur le modèle des créneaux : `orders_reserved` (X prochains acheteurs) et `quantity_reserved` (pièces mises en offre), écrits uniquement par `place_order` et la libération. Ordre fixe des verrous : idempotence, quota mensuel, téléphone, créneau, campagne, articles, quotas journaliers.
- **Attribution par ligne** : `order_items.campaign_item_id`, `unit_price_cents` (prix appliqué) et `regular_unit_price_cents` (prix habituel). La remise et le montant via l'offre se calculent sans hypothèse.
- **Campagne publiée figée** : ce que le client a vu reste vrai.
- **Absence client** : annulation avec `cancel_reason = 'no_show'`, sans changer la matrice des statuts.
- **Visuels** : rendu déterministe à partir des données de la campagne publiée et des templates Scrap Cooking (`next/og`), sans IA. Route publique `/[slug]/offre/[offre]/visuel`, lue avec la clé anonyme : la RLS refuse les brouillons et les offres closes (§19).
- **IA (V3)** : produit une proposition de campagne en brouillon ; seules les fonctions de publication et `place_order` appliquent.

### 6.7 Images

- Bucket `business-media` en lecture publique, chemins `businesses/{business_id}/…`, écriture contrôlée par une policy Storage (membre du business = premier segment du chemin).
- Recadrage et conversion WebP (max 1600 px) dans le navigateur avant envoi. On évite ainsi la transformation d'images Supabase, payante.
- Affichage par `next/image` (tailles responsives, lazy loading).

## 7. Sécurité

| Sujet | Mesure |
|---|---|
| Isolation | RLS sur 100 % des tables exposées, clés étrangères composites, tests pgTAP inter-commerçants |
| Entrées | Zod sur chaque Server Action / route, contraintes `CHECK` en base, aucun SQL concaténé |
| Secrets | `server-only` sur les modules sensibles, variables d'env validées au démarrage, seules les clés `NEXT_PUBLIC_*` (anon, publishable) côté client |
| Routes | `proxy.ts` rafraîchit la session ; chaque layout privé revérifie l'utilisateur côté serveur (`getUser()`, jamais la session non vérifiée) |
| Admin | MFA TOTP obligatoire (AAL2), actions journalisées |
| Abus | Rate limit Postgres (`rate_limits`), Turnstile sur l'inscription et le checkout, limites Supabase Auth |
| Webhooks | Vérification de signature Stripe, idempotence |
| Journalisation | `audit_logs` : changements de prix, statuts, remboursements, rôles, abonnements, actions admin |
| En-têtes | CSP, `X-Robots-Tag: noindex` sur `/app`, `/admin`, `/onboarding` |
| Sauvegardes | Supabase Pro (sauvegardes quotidiennes) ; PITR recommandé en production |

## 8. SEO et performance

- Storefront : `generateMetadata`, image Open Graph dynamique aux couleurs du thème, JSON-LD `Bakery` (adresse, `openingHoursSpecification`) par établissement, `sitemap.ts` listant les boutiques publiées.
- Les données catalogue sont lues par le client public sans cookie et mises en cache (`"use cache"` + `cacheTag('business:<id>')`), invalidées lors d'une publication ou d'une modification produit. Les créneaux restent dynamiques.
- `robots.ts` exclut les zones privées ; layouts privés en `noindex`.
- Objectif : LCP < 2,5 s en 4G sur la page boutique.

## 9. Services externes requis

| Service | Usage | Statut |
|---|---|---|
| Supabase | 2 projets (staging, production), région Paris | à créer |
| Stripe | Compte plateforme, mode test, Connect activé, Billing | à créer / configurer |
| Brevo | Emails transactionnels (domaine vérifié SPF/DKIM/DMARC), SMS transactionnels (expéditeur alphanumérique « SWEETLINK ») | à créer |
| INSEE — API Sirene | Vérification des SIRET (gratuite, clé d'intégration) | à créer |
| Vercel | **Pro requis** (le plan Hobby interdit l'usage commercial) | à créer |
| Nom de domaine | `sweetlink.fr` (disponibilité/propriété à vérifier) | à vérifier |
| Cloudflare Turnstile | Anti-bot (gratuit) | optionnel |
| Sentry | Suivi des erreurs (offre gratuite) | optionnel |
| OrbStack | Supabase local + tests RLS | installé (2.2.5), moteur Docker 29 |

## 9 bis. Environnements

Trois environnements strictement séparés. Aucune ressource n'est partagée entre eux.

| | Développement | Staging | Production |
|---|---|---|---|
| Supabase | local (OrbStack, `supabase start`) | projet hébergé dédié | projet hébergé dédié (Pro, PITR) |
| Stripe | mode test | mode test (compte de test Connect) | mode live |
| Emails | Mailpit local (inclus dans Supabase local) | Brevo, sous-compte ou expéditeur dédié | Brevo |
| SMS | `dev-outbox` (codes visibles dans Mailpit) | Brevo, liste blanche de numéros de l'équipe | Brevo |
| Sirene | réponses enregistrées | API réelle | API réelle |
| Vercel | `next dev` | déploiements *Preview* | déploiement *Production* |
| Données | `seed.sql` fictif | seed fictif | données réelles |

Garde-fous :
- `APP_ENV` (`development` | `staging` | `production`) est validé au démarrage. L'application **refuse de démarrer** si une clé `sk_live_` est présente hors production, si une clé `sk_test_` est présente en production, ou si le canal `dev-outbox` est activé en production.
- Les seeds ne contiennent que des données fictives marquées comme telles (SIRET de test, emails `@example.test`).
- Aucune copie de la base de production vers staging ou dev. Pour reproduire un incident, on utilise un export **anonymisé**.
- Les migrations sont versionnées dans `supabase/migrations` et appliquées dans l'ordre dev → staging → production par la CI (`supabase db push`), jamais à la main en production.

## 10. Décisions architecturales (journal)

| # | Décision | Conséquence |
|---|---|---|
| D1 | Monolithe Next.js, 4 surfaces en route groups | Un seul déploiement, code partagé ; l'admin pourra être isolé sur un sous-domaine plus tard |
| D2 | URLs par chemin + slugs réservés | Simple pour Instagram ; domaines personnalisés possibles plus tard |
| D3 | Base partagée + RLS + FK composites | Scalable à des milliers de tenants sans provisioning |
| D4 | Modèle multi-établissements dès le départ (`store_id` partout) | Le multi-établissements (phase 14) se résume à l'UI, sans migration de données |
| D5 | Création de commande dans une fonction SQL transactionnelle | Atomicité créneaux/quotas/limites garantie par Postgres |
| D6 | Créneaux calculés, matérialisés à la réservation | Aucun cron de génération ; un changement d'horaire ne touche que le futur |
| D7 | Quotas produits **journaliers** par établissement (et non un stock global) | Colle au métier : « 30 croissants réservables par jour » ; la gestion de stock complète reste hors MVP |
| D8 | Stripe Connect en direct charges | Fonds jamais mélangés ; le commerçant gère son compte Stripe |
| D9 | Thèmes prédéfinis **en code** (typés), préférences commerçant **en base** (brouillon / publié) | Thèmes versionnés et testés ; ajouter un thème = un fichier ; les polices sont chargées par `next/font` au build |
| D10 | Illustrations en SVG statiques référencées par `illustration_id` | Remplaçables fichier par fichier par un illustrateur, utilisables dans les visuels OG/QR |
| D11 | Montants en centimes (`integer`), devise EUR | Aucune erreur d'arrondi |
| D12 | Clients finaux sans compte | Parcours minimal ; la page de confirmation est accessible par un jeton non devinable |
| D13 | ~~Aucune commission sur les ventes~~ — **remplacée par D29 le 30/11/2026** | — |
| D14 | Offres pilotées par les données (`subscription_plans.limits/features`) | Tarifs et limites modifiables depuis l'admin sans déploiement |
| D15 | Essai géré par Sweet Link, expiration calculée | Pas de carte demandée ; impossible de prolonger un essai par une panne de cron |
| D16 | Un essai par SIREN, garanti par un index unique dans un registre indépendant du compte | Supprimer puis recréer un compte ne redonne jamais d'essai |
| D17 | Données antifraude dans le schéma `private`, non exposé, identifiants stockés en HMAC | Inaccessibles aux commerçants ; détection possible sans conserver de données en clair |
| D18 | Brevo pour emails et SMS | Un seul fournisseur européen ; le SMS client futur réutilise la même intégration |
| D19 | Dev / staging / production séparés, garde-fous au démarrage | Impossible d'utiliser des clés live ou des données réelles hors production |
| D20 | Écritures sensibles de l'onboarding par des fonctions SQL réservées au rôle service, appelées par des Server Actions | Le navigateur ne fournit jamais SIREN, état Sirene, score ni décision ; Postgres revérifie email confirmé, mobile vérifié et propriété |
| D21 | Droits `UPDATE` par colonne sur `businesses` et `profiles` | La RLS filtre les lignes, pas les colonnes : sans cela, un propriétaire pouvait modifier son SIREN ou son statut |
| D22 | Lecture de session derrière `connection()` et dans `<Suspense>` | Compatible avec Cache Components et le pré-rendu partiel : la coque de page reste statique |
| D23 | Import du catalogue en `security invoker` | La RLS s'applique : un employé ou une autre boutique ne peut pas copier. `avancer_onboarding` reste `security definer`, limitée au propriétaire et à l'étape 4 |
| D24 | Activation minimale (étape 5) livrée en phase 6, éditeur d'apparence en phase 12 (branding léger) | Une vitrine est joignable dès la phase 6 ; la publication exige horaires et un produit en ligne |
| D25 | `place_order` appelée par une Server Action avec le rôle service ; le formulaire n'envoie ni prix ni identifiant de boutique | Les prix, la boutique et l'établissement viennent toujours de la base ; limites de débit par IP et par email avant l'appel |
| D26 | Réservation par `INSERT … ON CONFLICT DO UPDATE … WHERE booked < capacity`, idempotence par verrou consultatif sur la clé | 20 commandes simultanées sur 5 places donnent exactement 5 réservations ; un double clic ne crée qu'une commande |
| D27 | Notifications écrites en file dans la transaction de commande | La commande ne dépend pas de Brevo ; l'envoi arrive en phase 7 |
| D28 | Vitrine en `"use cache"` étiquetée par boutique et par adresse, invalidée par `updateTag` dans les actions commerçant | Lecture publique rapide ; une modification est visible au rechargement suivant |
| D29 | Modèle économique : 5,99 € HT/mois + 2 % sur les commandes réalisées via Sweet Link | Registre de commission par commande (phase 13) ; motif d'annulation et créneau nécessaires à l'assiette ; valeurs de plans à aligner |
| D30 | Commission facturée par Stripe Billing, jamais par `application_fee_amount` | Fonctionne avec le paiement au retrait ; une seule voie de facturation, pas de double prélèvement quand Connect arrivera |
| D31 | Pilote en paiement au retrait ; Stripe Connect après le pilote | Absences gérées dès la phase 8 ; libération unique réutilisée par l'expiration des paiements |
| D32 | Moteur de campagnes unique, issu de `preorder_*` | Pas de tables parallèles ; flash et saisonnier partagent `place_order` et la libération |
| D33 | Attribution par ligne, prix habituel conservé | Montant via l'offre et remise exacts ; aucun indicateur fondé sur `payment_status` au retrait |
| D34 | Tests livrés dans chaque phase, CI minimale dès la phase 8, parcours E2E avant le pilote | La phase 21 ne couvre plus que charge, performance, audit externe et passage à l'échelle |
| D35 | Moteur graphique déterministe ; IA seulement en proposition (V3) | Aucune dépendance externe pour publier une campagne ; les règles restent appliquées en base |

## 11. État après la phase 2

Le socle est en place. Les phases suivantes s'appuient dessus sans le reconstruire.

Réalisé :

- Application Next.js 16.4.6 (App Router, `proxy.ts`, Cache Components), TypeScript strict, Tailwind CSS 4.3.3.
- Clients Supabase : navigateur, serveur (cookies), public (anon sans session), administration (rôle service, module `server-only`).
- Cinq migrations versionnées, RLS forcé, tests pgTAP et test d'isolation par l'API.
- Jetons et composants de base. Les six thèmes et les stickers restent la phase 3.
- Garde-fous d'environnement au démarrage (`src/instrumentation.ts`).

Écarts assumés par rapport à l'esquisse, sans changer les décisions produit :

- Postgres local **17** (version par défaut de la CLI). La recette et la production doivent utiliser la même version majeure.
- SIREN et SIRET sont du `text` contrôlé par une expression régulière. `char(n)` complétait les valeurs avec des espaces.
- La colonne d'option s'appelle `option_type` (`type` est un mot réservé).
- Le compteur de commandes est dans `private.order_counters`, pas dans `businesses.order_seq`, pour qu'un visiteur ne puisse pas le lire.
- `rate_limits` est dans le schéma `private`.
- `platform_admins.role` inclut `fraud_reviewer`, prévu par le module antifraude.
- L'anonyme n'a pas de `SELECT` sur `businesses`. La vitrine lit la vue `business_public`, qui ne contient que les colonnes publiables. La RLS filtre des lignes, pas des colonnes.
- Les politiques anonymes n'appellent pas `private.is_member` : le rôle `anon` n'a pas le droit d'exécuter cette fonction, et un `OR` SQL n'évite pas l'appel.

Reporté volontairement, parce que ce n'est pas le socle :

- `place_order`, libération des réservations, copie du catalogue, publication de thème, anonymisation des commandes.
- Aucune politique d'insertion ouverte sur `businesses`. La phase 4 ajoutera une fonction contrôlée.
- Les tables de bibliothèque catalogue existent et sont vides.
- Comptes Supabase hébergés, Stripe, Brevo, Sirene et Turnstile : la configuration est prête, les comptes ne sont pas créés.
- Politique de sécurité de contenu stricte (nonces) : les en-têtes de base sont posés, la CSP complète attend le site public.
- Test parallèle de dix connexions sur `grant_trial` : l'unicité est portée par l'index unique et `ON CONFLICT DO NOTHING`. Ce test de charge n'a pas été exécuté.
- Le test de vingt commandes simultanées sur un créneau appartient à la phase 6, avec `place_order` (fait : `npm run test:creneaux`).

## 12. État après la phase 3

Le moteur de thèmes, les six thèmes et les stickers existent en code. Le détail et les écarts sont dans `docs/DESIGN_SYSTEM.md` §11.

- Les thèmes restent en code (D9). La configuration commerçant est validée par `src/themes/schema.ts`, avec la même version que `storefront_themes.schema_version`.
- Aucune migration dans cette phase.
- Page interne `/fondations` : rendu des six thèmes, atelier de réglages, bibliothèque de stickers. Elle n'est pas indexée et ne contient que des données fictives.

## 13. État après la phase 4

Authentification et onboarding (étapes 1 et 2) en place. Détail et vérifications dans `docs/PHASE_04_REPORT.md`.

- Routes : `/inscription`, `/inscription/email-envoye`, `/connexion`, `/mot-de-passe-oublie`, `/nouveau-mot-de-passe`, `/auth/confirm` (route de vérification du lien email, PKCE `token_hash`), `/onboarding` (redirige vers l'étape en cours), `/onboarding/mobile`, `/onboarding/boulangerie`, `/onboarding/essai`, `/app` (espace minimal : nom, offre, fin d'essai).
- Code : `src/features/auth` (schémas, actions, session, formulaires), `src/features/onboarding` (état, actions, formulaires, barre d'étapes), `src/features/identite` (SIRET, téléphones, normalisations, emails jetables), `src/features/sirene` (client, interprétation, réponses enregistrées), `src/features/sms`, `src/lib/securite` (HMAC, chiffrement AES-256-GCM, OTP, cookie signé, Turnstile, limites de débit, journal).
- Une migration : `20261127100000_onboarding.sql`.
- Les formulaires sont des Server Actions avec `useActionState` ; chaque action revalide tout avec Zod et relit l'utilisateur côté serveur.
- Écart avec la feuille de route : l'onboarding « en 5 étapes » est livré pour ses étapes 1 et 2. Les étapes 3 à 5 sont affichées « bientôt » et arrivent avec les phases 5, 6 et 8.

## 14. État après la phase 5

Le commerçant gère son catalogue. Détail et vérifications dans `docs/PHASE_05_REPORT.md`.

- Routes : `/app/catalogue`, `/app/catalogue/[produit]`, `/onboarding/catalogue`. L'accueil `/app` affiche les compteurs et le logo.
- Code : `src/features/catalogue` (prix, images, schémas, lecture, actions, formulaires).
- Une migration : `20261128120000_catalogue.sql`. Bibliothèque de 7 catégories et 24 produits fictifs, import `public.import_catalog_template`, photo principale `public.definir_image_principale`, passage à l'étape 4 `public.avancer_onboarding`.
- Les écritures passent par la session du commerçant. Le rôle service n'est pas utilisé dans le navigateur.
- Le mode d'affichage de toute la boutique reste à faire (phase 12 depuis la feuille de route du 30/11/2026). Chaque produit enregistre déjà `image_mode` (`auto`, `illustration`, `photo`) et l'aperçu commerçant utilise le mode hybride.
- Écart avec l'esquisse : la copie s'appelle `public.import_catalog_template` et copie toute la bibliothèque. `is_customizable` reste sur le modèle ; le commerçant reçoit l'option texte, la table `products` n'a pas cette colonne.

## 15. État après la phase 6

Le client commande et paie au retrait. Détail et vérifications dans `docs/PHASE_06_REPORT.md`.

- Routes publiques : `/[slug]`, `/[slug]/produit/[produit]`, `/[slug]/panier`, `/[slug]/commande/[jeton]` (non indexée, sans référent). Routes commerçant : `/app/horaires`, `/onboarding/horaires`, `/onboarding/activation`.
- Code : `src/features/horaires` (réglages, plages, fermetures, publication), `src/features/boutique` (lecture en cache, étiquettes, interface de la vitrine), `src/features/commande` (panier local, règles des choix, créneaux, Server Action `passerCommande`), `src/lib/dates.ts`.
- Une migration : `20261129100000_commandes.sql`. Le flux suit §6.1 et §6.2 ; les écarts sont dans le rapport.
- Le panier vit dans `localStorage`, par boutique. Il ne contient que des identifiants et des quantités ; le serveur recalcule tout.
- Écart avec la feuille de route : l'activation minimale (D24) est livrée ici. Le droit `slot_capacity` de l'offre Starter n'est pas encore appliqué.

## 16. État après la phase 7

Le commerçant suit ses commandes. Détail et vérifications dans `docs/PHASE_07_REPORT.md`.

- Routes : `/app` (synthèse du jour), `/app/commandes`, `/app/commandes/[commande]`, `/app/commandes/historique`.
- Code : `src/features/commandes` (lecture, transitions, cartes), `src/features/notifications` (texte et envoi), `src/app/api/cron/notifications`.
- Une migration : `20261130120000_temps_reel_commandes.sql`. Elle publie `orders` dans `supabase_realtime` et passe la table en identité de réplication complète. La RLS n'est pas modifiée.
- `passerCommande` déclenche l'envoi avec `after()`. L'échec d'un e-mail ne fait pas échouer la commande. Aucun nouveau modèle n'est créé lors d'un changement de statut.
- Sans `BREVO_API_KEY`, le développement livre dans Mailpit. Hors développement, la ligne reste en échec. `CRON_SECRET` absent : la relance répond 503.

## 17. État après la phase 8

`place_order` applique une offre. Détail dans `docs/PHASE_08_REPORT.md`.

- Une migration : `20261201100000_campagnes.sql`. Les tables `preorder_*` deviennent `campaigns` et `campaign_items`. `place_order` reçoit un champ facultatif `campagne`. Les fonctions commerçant sont `enregistrer_campagne`, `publier_campagne`, `cloturer_campagne`, `archiver_campagne` et `marquer_absent`. Le droit `campaigns` est porté par le plan.
- Les règles appliquées en base (S3 à S8) sont au §6.8. `authenticated` n'écrit plus directement dans les tables de campagne.
- Application : messages des refus d'offre, badge « Via l'offre » et bouton « Client absent » sur la fiche commande, quantité maximale par jour sur la fiche produit. La CI arrive avec `.github/workflows/ci.yml`.

## 18. État après la phase 9

Le commerçant crée et suit ses offres, et le client commande au prix de l'offre. Détail dans `docs/PHASE_09_REPORT.md`.

- Routes : `/app/campagnes`, `/app/campagnes/nouvelle`, `/app/campagnes/[campagne]`, `/app/campagnes/[campagne]/modifier`, `/[slug]/offre/[offre]`.
- Code : `src/features/campagnes` (règles d'intention dans le fuseau de la boutique, lecture, Server Actions, formulaire, carte de suivi) et `src/features/boutique/offres.ts` (lecture publique des offres). `src/features/commande` gagne le prix de l'offre dans le panier, les créneaux limités à la fenêtre de l'offre et la mémoire de l'offre retenue (`use-offre.ts`).
- Une migration : `20261202100000_suivi_campagnes.sql` (`droit_campagnes`, `bilans_campagnes` en `security invoker`).
- L'offre retenue dans `localStorage` ne sert qu'à l'affichage. Le panier relit les offres en base, et `place_order` recalcule tout.

## 19. État après la phase 10

Chaque offre publiée a sa story Instagram. Détail dans `docs/PHASE_10_REPORT.md`.

- Route : `GET /[slug]/offre/[offre]/visuel`, PNG 1080 × 1920 par `ImageResponse`. Elle répond 404 dès que la RLS anonyme ne voit plus l'offre ou que l'offre est complète.
- Code : `src/features/visuels` contient le modèle pur (`modele.ts`), le gabarit Satori (`gabarit.tsx`), ainsi que les polices et les stickers convertis en PNG par `sharp` (`ressources.ts`). La carte « Visuel pour la story » est dans `src/features/campagnes/ui/visuel.tsx`.
- Le rendu ne dépend ni de l'heure ni de l'ordre de lecture : produits dans l'ordre de la vitrine, limite de commandes plutôt que places restantes, date de référence fixe pour la phrase de retrait.
- Aucune migration. `sharp` devient une dépendance directe.
