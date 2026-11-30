# Sweet Link — Protocole de développement

Un autre développeur doit pouvoir installer le projet, lancer la base et les tests sans deviner.

## Prérequis

- macOS, OrbStack lancé (moteur Docker).
- Node 24 et npm 11.
- Le dépôt cloné. Les dépendances s'installent avec `npm install`.

## Installation

```bash
npm install
cp .env.example .env.local
npm run supabase:start
npm run supabase:status
```

Reporter dans `.env.local` l'URL d'API, la clé anonyme et la clé `service_role` affichées par `supabase status`. Garder `APP_ENV=development` et `SMS_CHANNEL=dev-outbox`.

## Démarrage

```bash
npm run dev
```

L'application écoute sur `http://localhost:3000`. La page d'accueil interroge `GET /api/sante`, qui lit les offres réelles dans `subscription_plans`. Si la base est arrêtée, la route répond 503 et la page affiche l'erreur. Elle n'invente pas de chiffres.

Studio : `http://127.0.0.1:54323`. Courriels locaux : `http://127.0.0.1:54324`.

## Base de données

Les migrations sont dans `supabase/migrations`. On ne modifie pas une base à la main.

```bash
npm run db:reset     # rejoue toutes les migrations et le seed (local uniquement)
npm run supabase:stop
```

`db:reset` détruit les données locales. Ne jamais lancer cette commande contre la recette ou la production.

Pour une nouvelle évolution de schéma : un nouveau fichier daté dans `supabase/migrations`. Ne pas réécrire une migration déjà appliquée en recette. En local, pendant qu'aucune recette n'existe, une correction de migration déjà appliquée exige `npm run db:reset`.

Les types générés, si besoin : `npm run db:types`.

## Tests

```bash
npm test             # garde-fous d'environnement (Vitest)
npm run test:db      # isolation SQL et essais (pgTAP, base locale allumée)
npm run test:isolation
npm run typecheck
npm run lint
npm run build
```

`test:db` et `test:isolation` exigent `supabase start`. Ils créent deux entreprises et deux utilisateurs, vérifient l'isolation, puis nettoient leurs données. Le second utilise `.env.local`.

## Règles pour les phases suivantes

- Ne pas désactiver la RLS pour faire passer un écran.
- Ne pas accorder `INSERT` sur `businesses`, `orders`, `payments` ou `subscriptions` au rôle `authenticated`. Passer par une fonction contrôlée.
- Ne pas lire `businesses` avec la clé anonyme. Utiliser `business_public`.
- Ne pas mettre la clé de service dans un composant client.
- Ne pas ajouter Stripe, Brevo, Sirene ou Turnstile avant la phase qui les utilise.
- Les thèmes, stickers et illustrations sont la phase 3. Les jetons de `src/app/globals.css` sont le point d'appui.
- Le site entier reste `noindex` jusqu'à la phase 14.

## Arborescence utile

```
src/app/                  page d'accueil, /api/sante, layouts privés vides
src/components/ui/        primitives
src/components/socle/     page de vérification du socle
src/lib/env/              validation des variables
src/lib/supabase/         quatre clients (navigateur, serveur, public, admin)
src/proxy.ts              rafraîchissement de session
supabase/migrations/      schéma
supabase/tests/database/  preuves d'isolation
scripts/test-isolation-api.mts
docs/                     architecture, base, sécurité, environnements
```
