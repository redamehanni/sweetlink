# Sweet Link — Environnements

Trois environnements. Aucune clé, aucune base et aucun utilisateur n'est partagé.

| | Développement | Recette | Production |
|---|---|---|---|
| `APP_ENV` | `development` | `staging` | `production` |
| Supabase | local, OrbStack, `npm run supabase:start` | projet hébergé à créer | projet hébergé à créer |
| Stripe | vide, ou clés `sk_test_` / `pk_test_` | clés de test uniquement | clés `sk_live_` / `pk_live_` et `STRIPE_LIVE_ENABLED=true` |
| SMS | `dev-outbox` | Brevo, numéros de l'équipe | Brevo |
| Données | migrations + données de référence | seed fictif, jamais une copie production | données réelles |

Les projets hébergés de recette et de production ne sont pas créés. Ce document décrit comment les brancher. Ne pas inventer de clés.

## Variables

Le modèle est `.env.example`. Le fichier réel est `.env.local` (ignoré par git).

| Variable | Où | Rôle |
|---|---|---|
| `APP_ENV` | serveur | `development`, `staging` ou `production` |
| `NEXT_PUBLIC_APP_URL` | public | URL de l'application |
| `NEXT_PUBLIC_SUPABASE_URL` | public | URL du projet Supabase de cet environnement |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Clé anonyme, protégée par la RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | serveur | Contourne la RLS. Jamais dans le navigateur |
| `STRIPE_SECRET_KEY` | serveur | Vide tant que la phase paiements n'est pas commencée |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | public | Idem |
| `STRIPE_WEBHOOK_SECRET` | serveur | Signature du webhook abonnements |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | serveur | Signature du webhook Connect |
| `STRIPE_LIVE_ENABLED` | serveur | `true` seulement en production |
| `BREVO_API_KEY` | serveur | Emails et SMS. Sans clé, le développement utilise Mailpit ; la recette et la production laissent l'e-mail en échec |
| `EMAIL_FROM` | serveur | Expéditeur vérifié chez Brevo, obligatoire dès que la clé est présente. Exemple : `Sweet Link <bonjour@sweetlink.fr>` |
| `CRON_SECRET` | serveur | Secret de `POST /api/cron/notifications`, en-tête `Authorization: Bearer`. Absent : la route répond 503 |
| `SMS_CHANNEL` | serveur | `dev-outbox` ou `brevo` |
| `SMS_DAILY_CAP` | serveur | Plafond quotidien (alerte à 80 %, coupure à 100 %) |
| `SMS_DEV_OUTBOX_URL` | serveur | Mailpit local : SMS de vérification et e-mails de commande en développement |
| `SIRENE_CHANNEL` | serveur | `insee` (API réelle) ou `fixtures` (réponses enregistrées, développement uniquement) |
| `SIRENE_API_KEY` | serveur | Vérification SIRET. Obligatoire en production |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | public | Anti-bot. Clé de test Cloudflare en local |
| `TURNSTILE_SECRET_KEY` | serveur | Anti-bot. Clé de test Cloudflare en local |
| `FRAUD_HMAC_SECRET` | serveur | 32 caractères minimum, différent dans chaque environnement. Obligatoire pour l'inscription. Sert aussi, par dérivation HKDF, à chiffrer le mobile en attente de vérification |

Supabase Auth local lit en plus `supabase/.env` (ignoré par git) : `SUPABASE_AUTH_CAPTCHA_SECRET`, la clé secrète de test de Turnstile. Sur les projets hébergés, le secret Turnstile se règle dans le tableau de bord Supabase (Auth, protection anti-bot).

## Garde-fous

`src/instrumentation.ts` valide ces variables au démarrage du serveur Node. L'application refuse de démarrer si :

- `STRIPE_LIVE_ENABLED=true` en dehors de la production ;
- une clé `sk_live_` ou `pk_live_` est présente hors production ;
- une clé `sk_test_` ou `pk_test_` est présente en production ;
- une clé réelle est présente sans `STRIPE_LIVE_ENABLED=true` ;
- `SMS_CHANNEL=dev-outbox` en production ;
- `FRAUD_HMAC_SECRET` est absent en production, ou fait moins de 32 caractères lorsqu'il est renseigné ;
- `SIRENE_CHANNEL=fixtures` hors développement, ou `SIRENE_API_KEY` absente en production ;
- `BREVO_API_KEY` absente alors que les SMS passent par Brevo en production ;
- les clés Turnstile manquent en recette ou en production, ou ce sont les clés de test en production.

Les tests de ces règles sont dans `src/lib/env/validate.test.ts`.

## Développement local

1. OrbStack doit être lancé.
2. `npm run supabase:start`
3. `npm run supabase:status` donne l'URL et les clés de démo locales.
4. Les copier dans `.env.local` avec `APP_ENV=development`, `SMS_CHANNEL=dev-outbox` et `STRIPE_LIVE_ENABLED=false`.

Ports locaux : API `54321`, base `54322`, Studio `54323`, Mailpit `54324`. Les emails d'authentification et les SMS de développement (destinataire `<chiffres>@sms.sweetlink.local`) s'y lisent.

Auth local (`supabase/config.jsonc`) : confirmation d'email obligatoire, lien valable une heure, renvoi limité à un par minute, mot de passe de 10 caractères minimum avec lettres et chiffres, Turnstile activé, modèles d'email en français dans `supabase/templates/`. Ces réglages sont à reporter à l'identique sur les projets hébergés, avec le SMTP Brevo. Utilisateur base `postgres`, mot de passe `postgres`, base `postgres`.

Les clés JWT locales de Supabase sont des clés de démonstration, identiques sur toutes les machines. Elles ne protègent que la base locale. Ne jamais les réutiliser sur un projet hébergé.

## Recette

1. Créer un projet Supabase distinct, région Paris, Postgres 17.
2. `npx supabase link --project-ref <ref-recette>`
3. `npx supabase db push` pour appliquer les migrations. Ne pas modifier le schéma à la main.
4. Renseigner les variables de recette dans l'hébergeur, avec `APP_ENV=staging` et des clés Stripe de test.
5. Ne pas y importer d'export de production. Pour un incident, uniquement un export anonymisé.

## Production

1. Projet Supabase distinct du projet de recette. Sauvegardes et PITR du plan Pro.
2. Variables propres, `APP_ENV=production`, `SMS_CHANNEL=brevo`, secret HMAC propre.
3. Clés Stripe réelles seulement lorsque les paiements sont prêts, avec `STRIPE_LIVE_ENABLED=true`.
4. Appliquer les migrations par `supabase db push` après la recette, jamais par le SQL Editor.

## Ce qui ne doit jamais être commité

`.env.local`, `.env.staging`, `.env.production`, `supabase/.env`, clés de service, secrets webhook, clé Sirene, clé Brevo, secret HMAC. `.gitignore` ignore `.env*` et réautorise seulement `.env.example`.
