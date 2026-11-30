# Sweet Link — Rapport de la phase 2

Date : 26/11/2026.

Le socle est en place. Aucune fonctionnalité métier (onboarding, catalogue, boutique, paiements, abonnements, administration) n'a été construite. La phase 3 n'est pas commencée.

## Critères vérifiés

- [x] Le projet démarre localement. `npm run dev` sert `http://localhost:3000` (Next.js 16.4.6).
- [x] OrbStack et Supabase local fonctionnent. `supabase db reset` a réappliqué les cinq migrations. API `54321`, base `54322`, Studio `54323`, Mailpit `54324`.
- [x] La connexion Supabase est opérationnelle. `GET /api/sante` répond `ok: true` avec les trois offres lues en base. La page d'accueil les affiche : Starter 0 €, Solo 9,90 € / 99 €, Multi 19,90 € / 199 €.
- [x] Les migrations s'exécutent. Reset local du 26/11/2026, cinq fichiers, sans erreur.
- [x] Le schéma correspond à l'architecture validée, avec les écarts documentés dans `docs/DATABASE.md` §7 et `docs/ARCHITECTURE.md` §11.
- [x] Les relations sont opérationnelles. Le test pgTAP 26 refuse une disponibilité qui mélange deux entreprises (clé étrangère composite, code `23503`).
- [x] Les politiques RLS sont activées et testées. `npm run test:db` : 42 tests, 2 fichiers, résultat PASS.
- [x] L'isolation entre deux entreprises réussit, en SQL et par l'API (`npm run test:isolation`).
- [x] Les variables sont séparées. `.env.example` est le modèle. `.env.local` est ignoré par git. Les garde-fous refusent une clé live hors production (6 tests Vitest).
- [x] Le build de production fonctionne. `npx next build` : compilation réussie, page d'accueil statique, `/api/sante` dynamique.
- [x] Le lint ne présente pas d'erreur bloquante. `npx eslint .` et `npx tsc --noEmit` terminent sans erreur.
- [x] Le design system de base est opérationnel. Page d'accueil : boutons, badges, alerte, champs, liste déroulante, fenêtre ouverte puis fermée.
- [x] La documentation est dans `docs/` : architecture, base, sécurité, environnements, protocole, ce rapport.
- [x] `PROGRESS.md` est mis à jour.

## Preuves d'isolation

Entreprise A et entreprise B, utilisateur A et utilisateur B, plus un visiteur.

En SQL (`supabase/tests/database/01_isolation.sql`) et par l'API PostgREST :

1. A lit ses propres données.
2. B lit ses propres données.
3. A ne lit pas la commande de B.
4. A ne modifie pas le produit de B (le prix reste 130 centimes).
5. A ne supprime pas le produit de B.
6. A ne peut pas changer son `business_id`.
7. Le visiteur ne lit ni les commandes ni la fiche privée `businesses`.
8. Le visiteur voit la boutique publiée, le produit actif et le thème publié. Il ne voit pas le brouillon ni la boutique non publiée.

Contrôles supplémentaires passés : le rôle `staff` ne change ni un prix ni un horaire ; un SIRET d'un autre SIREN est refusé ; un membre ne rejoint pas l'autre entreprise ; un membre ne s'inscrit pas comme administrateur ; `trial_registry` répond 404 sur l'API ; `grant_trial` est refusé au rôle authentifié.

Essais (`02_essais.sql`, 15 tests) : premier essai accordé, second refusé, droits Solo puis retour Starter après expiration calculée, le registre survit à la suppression de l'entreprise, le même SIREN reste refusé, le score IP est plafonné à 15, un SIREN déjà enregistré est refusé, la limite de débit bloque le troisième appel.

## Ce qui n'a pas été fait, volontairement

- Projets Supabase hébergés de recette et de production : non créés. Le branchement est décrit dans `docs/ENVIRONMENTS.md`.
- Comptes Stripe, Brevo, Sirene, Turnstile, Vercel : non créés.
- `place_order` et le test de vingt commandes simultanées : phase 6.
- Test de charge de dix `grant_trial` en parallèle : non exécuté. L'unicité repose sur l'index unique et `ON CONFLICT DO NOTHING`, prouvés par le second essai refusé, pas par une course réelle.
- Six thèmes, stickers, illustrations, échelles de couleur complètes : phase 3.
- Politique de sécurité de contenu à nonces : reportée. Les en-têtes `nosniff`, `Referrer-Policy`, `X-Frame-Options` et `Permissions-Policy` sont posés.
- Bibliothèque catalogue : tables présentes, contenu vide. Les produits types sont la phase 5, à partir des modèles.
- Aucune donnée client fictive dans `supabase/seed.sql`.
