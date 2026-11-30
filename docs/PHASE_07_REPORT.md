# Phase 7 — Tableau de bord commerçant

27 novembre 2026. La phase s'arrête ici. La phase 8 n'est pas commencée.

## Ce qui existait déjà

- Huit statuts : `pending_payment`, `new`, `confirmed`, `preparing`, `ready`, `picked_up`, `cancelled`, `refunded`.
- Matrice commerçant dans `private.transition_order_status` : `new → confirmed|cancelled`, `confirmed → preparing|cancelled`, `preparing → ready|cancelled`, `ready → picked_up|cancelled`. Le commerçant authentifié est forcé à l'acteur `merchant`. Le remboursement reste réservé à `stripe` ou `admin`, et seulement si le paiement est `paid`, `partially_refunded` ou `refunded`.
- Lecture des commandes par la RLS pour les membres. Aucun `UPDATE` pour le rôle authentifié. L'annulation libère le créneau et le quota, sans toucher à `payment_status`.
- File `notifications` écrite dans la même transaction que `place_order` : `commande_recue` pour le client, `nouvelle_commande` pour le commerçant si `contact_email` est renseigné. Clé d'unicité `dedupe_key`. Aucune politique pour `anon` ni `authenticated`.
- Espace `/app` : accueil, catalogue, horaires. Pas de commandes.
- Realtime prévu dans l'architecture, pas encore activé. Brevo prévu, clé absente du `.env.local`.

« À confirmer » n'est pas un statut distinct : c'est `new`. Le filtre s'appelle « Nouvelles ». Aucun statut n'a été ajouté. Il n'y a pas de colonnes de livraison : le retrait est le seul mode.

## Ce qui a été construit

Le commerçant consulte la journée, la file, la fiche et l'historique. Il accepte, prépare, marque prête, marque récupérée ou annule, uniquement dans la matrice. Une annulation affiche que le paiement n'est pas devenu un remboursement.

Les compteurs viennent des commandes de l'entreprise. « Du jour », « à préparer », « prêtes », « récupérées » et « à encaisser » suivent le créneau dans le fuseau de la boutique. « Nouvelles » compte toutes les dates, parce qu'une commande de demain attend déjà une réponse. « À encaisser » additionne les commandes du jour encore ouvertes. Le paiement au retrait n'est pas enregistré : ce n'est pas un chiffre d'affaires encaissé. L'indicateur est montré à toutes les offres ; le droit `statistics` reste pour une phase d'analyse ultérieure.

La file active est limitée à 80 commandes, les retraits les plus proches d'abord. L'historique charge 20 commandes par page, filtrable sur aujourd'hui, 7 jours, 30 jours ou tout, et par statut clos. La recherche porte sur le numéro et le nom, après retrait des caractères qui casseraient le filtre.

Le layout écoute `orders` filtré par l'entreprise de la session. Realtime applique la RLS. Un rafraîchissement de secours a lieu toutes les 30 secondes. Le son part seulement après « Activer le son ». L'écran peut rester allumé (`Wake Lock`) si le navigateur l'autorise.

`passerCommande` envoie la file après la réponse, avec `after()`. Un échec d'e-mail ne fait pas échouer la commande. La réservation `pending → sending` empêche un second envoi de la même ligne. Sans clé Brevo, le développement livre dans Mailpit. Hors développement, la ligne passe en erreur `brevo_non_configure`, puis `failed` au bout de cinq tentatives. Avec une clé mais sans `EMAIL_FROM`, l'erreur est `expediteur_absent`. Aucune notification n'est inventée lors d'un changement de statut.

`POST /api/cron/notifications` exige `Authorization: Bearer` égal à `CRON_SECRET`. Sans secret, la route répond 503. Le segment `dynamic` a été retiré : il est incompatible avec `cacheComponents`. La route reste dynamique parce qu'elle lit la requête.

## Fichiers créés

- `src/features/commandes/statuts.ts`, `lecture.ts`, `actions.ts`, `statuts.test.ts`
- `src/features/commandes/ui/synthese.tsx`, `carte-commande.tsx`, `filtres.tsx`, `veille.tsx`
- `src/app/(business)/app/commandes/page.tsx`
- `src/app/(business)/app/commandes/[commande]/page.tsx`
- `src/app/(business)/app/commandes/historique/page.tsx`
- `src/features/notifications/messages.ts`, `envoyer.ts`, `envoi-local.test.ts`
- `src/app/api/cron/notifications/route.ts`, `route.test.ts`
- `supabase/migrations/20261130120000_temps_reel_commandes.sql`
- `supabase/tests/database/06_dashboard.sql`

## Fichiers modifiés

- `src/app/(business)/app/layout.tsx`, `page.tsx` : navigation, pastille, veille, synthèse. La session est lue derrière `Suspense`.
- `src/components/espace/nav-espace.tsx` : onglet Commandes, défilement horizontal.
- `src/features/commande/actions.ts` : envoi après la commande.
- `src/lib/dates.ts` : heure lisible et bornes d'un jour civil dans le fuseau.
- `src/lib/env/validate.ts`, `.env.example` : `EMAIL_FROM`, `CRON_SECRET`.
- `scripts/test-isolation-api.mts` : A ne change pas le statut de B, et ne saute pas une étape.
- `vitest.config.ts` : les tests peuvent importer un module `server-only`.
- `PROGRESS.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/SECURITY.md`, `docs/ENVIRONMENTS.md`, `docs/DESIGN_SYSTEM.md`.

## Réutilisé

`lireAdhesion`, `transition_order_status`, la file écrite par `place_order`, `formaterPrix`, `libelleRetrait`, `Badge`, `Button`, `Alert`, les jetons Scrap Cooking, Mailpit déjà utilisé pour les SMS.

## Tests

| Vérification | Résultat |
|---|---|
| `npx tsc --noEmit` | réussi |
| `npm test` | 297 réussis, 1 ignoré (envoi Mailpit, lancé à part) |
| `npm run test:db` | 177 réussis, dont 14 dans `06_dashboard.sql` |
| `npm run test:isolation` | réussi : A ne lit pas la commande de B, ne la confirme pas, ne la fait pas passer à « prête » en se faisant passer pour Stripe |
| `npm run build` | réussi. `/api/cron/notifications` dynamique, pages commandes en rendu partiel |
| Envoi Mailpit (`TEST_ENVOI_MAIL=1`) | 4 lignes `pending` passées à `sent` en une tentative, sujets présents dans Mailpit |
| Route de relance locale | 503 tant que `CRON_SECRET` est absent |
| Navigateur, boutique d'exemple | synthèse (2 nouvelles, puis 1 après acceptation), recherche « Léa », fiche avec option « Cuisson : Bien cuite », paiement « Pas encore payé », acceptation de BOU-0002, historique vide, commande inconnue en page introuvable, catalogue inchangé |
| 390 px | pas de débordement de page ; onglets et filtres défilent dans leur bande. Champs à 16 px, actions à 44 px |
| 1280 px | pas de débordement. Les quatre onglets et la synthèse sont présents |

`06_dashboard.sql` vérifie aussi qu'une annulation laisse `payment_status = unpaid`, qu'un `UPDATE` direct est refusé (`42501`) et que la publication Realtime contient `orders` sans désactiver la RLS.

La coupure réseau n'a pas été simulée. L'échec d'une transition renvoie sur la fiche avec le message « Cette action n'est plus possible pour cette commande ». Le bip n'a pas été écouté : le bouton est là, le son ne part qu'après le geste, et seulement à l'insertion d'une commande.

## Problèmes

- `BREVO_API_KEY`, `EMAIL_FROM` et `CRON_SECRET` sont absents du `.env.local`. Rien n'a été simulé. Mailpit a réellement reçu les quatre e-mails déjà en file.
- Aucun `pg_cron` n'appelle la route. Une commande passée pendant que le serveur est éteint attend le prochain `after()` ou un appel authentifié de la route.
- BOU-0002, sur la boutique d'exemple, est passée de `new` à `confirmed` pendant l'essai du bouton Accepter. BOU-0001 est restée `new`. Le paiement des deux est `unpaid`.
- Le navigateur de Cursor signale une hydration : l'écart relevé est l'attribut `data-cursor-ref` injecté par l'outil, pas une différence de rendu de l'application.
- La file active s'arrête à 80 commandes. Au-delà, la recherche et l'historique restent le chemin.

## Hors périmètre, non développé

Paiement, Stripe, abonnements, catalogue, éditeur de boutique, fidélité, application native, caisse, comptabilité, stocks, marketplace, livraison externe. Une commande payée annulée ne sera pas remboursée par cet écran : ce flux appartient à la phase 9.

## Pour la suite

- Renseigner `BREVO_API_KEY`, `EMAIL_FROM` et `CRON_SECRET`, puis faire appeler `POST /api/cron/notifications` par un planificateur.
- Appliquer `20261130120000_temps_reel_commandes.sql` sur les projets hébergés avant d'y compter sur le temps réel.
- La phase 9 pourra faire évoluer `payment_status` et autoriser `refunded`. Le tableau de bord lit déjà ces états, il ne les déclenche pas.
