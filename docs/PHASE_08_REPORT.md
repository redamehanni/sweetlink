# Sweet Link — Rapport de la phase 8

Date : 30/11/2026.

`place_order` sait appliquer une offre de campagne sans jamais vendre deux fois la même pièce. Les tables de précommande sont devenues le moteur de campagnes unique. Le commerçant peut déclarer un client absent et fixer une quantité maximale par jour. Aucun écran de campagne n'existe encore : c'est la phase 9.

## Périmètre livré

**Base.** Migration `supabase/migrations/20261201100000_campagnes.sql` (détail dans `docs/DATABASE.md` §7, phase 8) :

- `preorder_campaigns` / `preorder_items` renommées en `campaigns` / `campaign_items` (contraintes, index, déclencheurs). `preorder_campaign_stores` est supprimée : une campagne porte un seul `store_id`.
- Intention (`unsold`, `first_buyers`, `happy_hour`), fenêtre de commande et fenêtre de retrait, limite d'acheteurs, clôture.
- Attribution ligne par ligne : `order_items.campaign_item_id` et `regular_unit_price_cents`. `orders.campaign_id` n'est rempli que si au moins une ligne est au prix de l'offre.
- `place_order` : champ facultatif `campagne`, prix recalculé en base (`least(prix offre + suppléments, prix habituel)`), limites de l'offre, une commande active par téléphone et par campagne, créneau dans la fenêtre de retrait. Les verrous sont pris dans un ordre fixe, et la libération suit le même ordre.
- `cancel_reason` sur la commande ; `public.marquer_absent` (fenêtre de 48 h après le créneau).
- Fonctions commerçant : `enregistrer_campagne`, `publier_campagne`, `cloturer_campagne`, `archiver_campagne`. `authenticated` n'écrit plus directement dans les tables de campagne.
- Droit `campaigns` dans `subscription_plans.features` (faux pour Starter), lu par `private.droit_campagnes`.

**Application.**

- Messages client pour les nouveaux refus (`src/features/commande/messages.ts`). Les refus d'offre proposent de commander au prix habituel.
- Fiche commande commerçant : badge « Via l'offre · nom », prix habituel barré sur les lignes en offre, motif d'annulation, bouton « Client absent » pendant la fenêtre autorisée.
- Fiche produit du catalogue : champ « Quantité maximale par jour », avec le rappel que les pièces vendues en offre comptent dedans.
- CI : `.github/workflows/ci.yml` (lint, types, Vitest ; Supabase local, pgTAP, scripts de concurrence et d'isolation).

## Décisions appliquées

| Point | Règle en base |
|---|---|
| S3 | Une campagne publiée est figée : `enregistrer_campagne` répond `campagne_figee`. On clôture, puis on crée une nouvelle campagne |
| S4 | Une commande **active** par téléphone et par campagne. Annulation et absence libèrent la place et les pièces ; le même client peut recommander |
| S5 | `product_daily_usage` est le seul compteur physique : toutes les pièces, en offre ou non, sous `daily_quota`. `quantity_limit` plafonne en plus les pièces au prix de l'offre. Publication refusée (`stock_insuffisant`) si une offre d'un jour promet plus que le quota restant |
| S6 | Panier mixte : seules les lignes des produits de l'offre prennent le prix de l'offre, recalculé côté serveur |
| S8 | Essai et plans payants ont les campagnes, pas Starter. Le droit est relu à la publication et à chaque commande |

## Critères vérifiés

- [x] Commandes classiques inchangées : `05_commandes.sql` et `06_dashboard.sql` verts sans modification de leurs assertions.
- [x] `npm run test:db` : **238 tests pgTAP** (7 fichiers), dont **61 nouveaux** dans `07_campagnes.sql`. Ils couvrent :
  - les droits ;
  - le cycle de vie : brouillon, publication, figeage, clôture, archivage ;
  - les prix : panier mixte, suppléments, plafond au prix habituel ;
  - les limites : acheteurs, pièces, maximum par commande, téléphone ;
  - la libération à l'annulation et à l'absence ;
  - le stock physique partagé (S5) ;
  - les fenêtres : pas commencée, terminée, brouillon, clôturée, créneau hors offre ;
  - l'acompte refusé et le droit perdu (S8) ;
  - l'isolation entre boutiques et la visibilité anonyme.
- [x] `npm run test:campagnes` (nouveau), lancé 11 fois de suite sans échec :
  - 20 commandes simultanées pour 5 places : 5 acceptées ;
  - 20 commandes simultanées pour 7 pièces : 7 acceptées ;
  - 20 commandes mêlées, en offre et au prix habituel, sur un quota de 6 : 6 pièces vendues ;
  - un même téléphone avec 5 clés en parallèle : 1 commande ;
  - compteurs de l'offre égaux aux commandes actives, avant et après 5 annulations ;
  - les 2 places libérées sont reprises par 2 clients sur 5.
- [x] `npm run test:isolation`, étendu aux campagnes. A ne lit, ne crée, ne publie, ne clôture et n'archive aucune campagne de B. A ne déclare pas d'absence chez B. L'écriture directe et la modification des compteurs sont refusées. Un visiteur voit l'offre publiée, jamais le brouillon.
- [x] Non-régression : `npm run test:creneaux` et `npm run test:essais` réussis.
- [x] `npm run typecheck`, `npm run lint` : aucune erreur.
- [x] `npm test` (Vitest) : 302 tests passés, dont la fenêtre d'absence, les motifs et les messages d'offre.
- [x] Migration rejouée sur une base vierge (`supabase db diff`, base fantôme) : aucune différence avec la base locale.
- [x] Navigateur, 360 px : le champ « Quantité maximale par jour » (police de 16 px, hauteur de 48 px) enregistre 40 pour « Baguette » dans `product_store_availability`.
- [ ] La CI n'a pas tourné sur GitHub : rien n'est poussé, puisque aucun commit n'a été demandé.

## Écarts et remarques

- La base locale a reçu la migration par `supabase migration up`, sans `db reset`, pour garder « Boulangerie Exemple Fictive » et ses comptes. Deux correctifs ajoutés en cours de route y ont été appliqués à la main, puis la base fantôme a confirmé l'absence d'écart avec le fichier :
  - le déclencheur de prix habituel ;
  - le renommage des contraintes.
- Un déclencheur remplit `regular_unit_price_cents` quand une insertion directe ne le fournit pas. Sans lui, `06_dashboard.sql` aurait dû être modifié.
- L'alerte d'hydratation visible dans le navigateur de test vient des attributs `data-cursor-ref` ajoutés par l'outil d'automatisation, pas de l'application.
- Le bouton « Client absent » est vérifié par pgTAP et Vitest. Il est montré dans le navigateur avec le parcours complet de la phase 9.
