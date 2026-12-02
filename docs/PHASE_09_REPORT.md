# Sweet Link — Rapport de la phase 9

Date : 30/11/2026.

Le commerçant crée une offre (invendus du jour, happy hour, premiers acheteurs), la publie et partage son lien. Le client ouvre l'offre, commande au prix de l'offre, et le commerçant suit le résultat sur une carte de suivi qui ne compte que les lignes vendues au prix de l'offre.

## Périmètre livré

**Base.** Migration `supabase/migrations/20261202100000_suivi_campagnes.sql` (détail : `docs/DATABASE.md` §7, phase 9) :

- `public.droit_campagnes(business)` : droit aux offres lisible par un membre (faux pour Starter et pour un non-membre).
- `public.bilans_campagnes(business)` : carte de suivi, `security invoker`, lignes attribuées uniquement.

**Espace commerçant** (onglet « Offres ») :

- `/app/campagnes` : trois cartes d'intention, puis les offres groupées (en cours et à venir, brouillons, terminées), chacune avec sa carte de suivi. Message clair pour Starter.
- `/app/campagnes/nouvelle?intention=…` : nom, fenêtre de retrait propre à l'intention, produits à cocher. Le prix se calcule avec la réduction choisie (−10 à −50 %, arrondi aux 5 centimes), et reste modifiable. « Publier l'offre » ou « Enregistrer le brouillon ».
- `/app/campagnes/[id]` : état, lien public (copier, partage natif), suivi, produits (vendus, restants, maximum par commande), actions selon l'état : publier, modifier, supprimer le brouillon, clôturer, archiver.
- `/app/campagnes/[id]/modifier` : brouillons seulement (S3).

**Règles par intention** (`src/features/campagnes/intentions.ts`, fuseau de la boutique) :

| Intention | Retrait | Contrainte |
|---|---|---|
| Invendus du jour | De maintenant à l'heure choisie, aujourd'hui | Quantité obligatoire par produit |
| Happy hour | Une seule plage datée (S10), 14 jours au plus | Heure de fin après l'heure de début |
| Premiers acheteurs | Du premier au dernier jour choisis | Nombre de commandes obligatoire |

Les commandes s'ouvrent dès l'enregistrement et ferment à la fin du retrait.

**Client :**

- `/[slug]/offre/[offre]` : prix de l'offre, prix habituel barré, pièces ou places restantes (lecture en direct). Une offre terminée, clôturée ou complète affiche « Cette offre est terminée » avec un lien vers la boutique. Une offre programmée annonce son heure de début, sans bouton d'ajout.
- L'offre ouverte est retenue dans `localStorage` (`sweetlink:offre:<entreprise>`) jusqu'à sa fin. Ses prix servent seulement à l'affichage de la barre panier.
- Panier : les offres en cours sont relues en base. Le prix de l'offre s'applique aux seuls produits concernés (S6), suppléments compris et plafonné au prix habituel, comme `place_order`. Les créneaux sont limités à la fenêtre de l'offre. Un champ caché `campagne` part avec la commande.
- Refus d'offre (`offre_epuisee`, `offre_deja_utilisee`, …) : message et bouton « Commander sans l'offre ». Il n'y a aucune impasse.

**Cohérence établissement.** L'offre et la quantité maximale par jour visent désormais l'établissement de la vitrine (le premier actif par position), comme la commande. Avant, c'était le premier par date de création.

## Critères de validation (VISION §4)

| Critère | Résultat |
|---|---|
| Vitest des règles d'intention (fuseau, bornes) | ✅ 21 tests : jour du fuseau et non du serveur, changement d'heure, 14 jours, heures et jours inversés, plage passée, retour du brouillon vers la saisie |
| Un cas pgTAP par intention | ✅ `08_marketing.sql`, 25 tests : invendus (quantité obligatoire, stock de l'offre), happy hour (créneau hors fenêtre refusé), premiers acheteurs (limite), carte de suivi, panier mixte, Starter, isolation |
| Vérification à 360 px | ✅ Formulaire, page d'offre, panier et fiche commande en émulation 360 px : champs en 16 px, cibles de 44 à 56 px, aucun défilement horizontal. Le test dans la vraie WebView Instagram relève du jalon pilote (staging) |
| Création en moins de 2 minutes | Parcours en trois gestes : intention, cocher les produits, publier. Les prix et la fenêtre sont pré-remplis. Non chronométré avec un commerçant |

## Parcours vérifié dans le navigateur

Boutique locale `boulangerie-exemple-fictive` :

1. Le commerçant crée « Happy hour du mardi » (Baguette 1,10 € au lieu de 1,40 €, 10 pièces, 2 par commande ; Pain aux noix 5,20 € au lieu de 6,50 €), puis la publie.
2. Le client ouvre le lien. Il voit les prix barrés et « Plus que 10 ». Il ajoute un Pain aux noix, puis une Baguette avec option depuis la fiche produit. La barre affiche 6,30 €.
3. Panier : prix de l'offre appliqués, créneaux limités à 10 h – 11 h 45, total 6,30 €. La commande BOU-0003 est créée. En base, `campaign_id` est rempli et chaque ligne garde son prix habituel.
4. Même téléphone, deuxième commande : « Une commande est déjà en cours avec cette offre pour ce numéro » (S4). « Commander sans l'offre » repasse au prix habituel (6,50 €) et rend tous les créneaux. BOU-0004 est créée sans offre.
5. Le commerçant voit le badge « Via l'offre · Happy hour du mardi » et accepte. Le créneau de cette commande de test a été avancé dans le passé en base locale, puis « Client absent » l'a annulée.
6. Carte de suivi : 1 annulation dont 1 client absent, ventes à zéro, 10 pièces de nouveau disponibles.

## Tests exécutés

| Suite | Résultat |
|---|---|
| `npm run test:db` (pgTAP) | 263/263 (dont `08_marketing` : 25) |
| `npm test` (Vitest) | 332 réussis, 1 ignoré (existant) |
| `npm run test:isolation` | Réussi. Il vérifie aussi `bilans_campagnes` et `droit_campagnes` entre entreprises et pour un visiteur |
| `npm run test:campagnes` | Réussi |
| `npm run test:creneaux`, `npm run test:essais` | Réussis |
| `npm run lint`, `npm run typecheck` | Propres |
| `supabase db diff --local` | Aucune différence |

## Points restants

- Fiche produit à options : le bouton affiche le prix habituel. Le prix de l'offre s'applique dans la barre et dans le panier.
- Après un refus serveur, la case « conditions » se décoche (comportement existant du formulaire de commande depuis la phase 6).
- Le lien d'un brouillon affiche « offre terminée » : la RLS ne distingue pas un brouillon d'une offre finie pour un visiteur.
- Données locales : deux commandes de test (BOU-0003 en absence, BOU-0004) et l'offre « Happy hour du mardi » restent dans la base de développement.
