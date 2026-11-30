# Sweet Link — Rapport de la phase 6

Date : 27/11/2026.

Un client ouvre la vitrine d'une boulangerie publiée, compose son panier, choisit un créneau de retrait, donne ses coordonnées et commande. Il paie au retrait. La commande est créée en une seule transaction Postgres qui recalcule les prix, réserve le créneau et vérifie les quotas. La phase 7 n'est pas commencée.

## Périmètre

**Commerçant.** Page `/app/horaires` : réglages de retrait (durée du créneau, capacité, délai de préparation, horizon de réservation), plages hebdomadaires et fermetures exceptionnelles. Étape 4 de l'onboarding (`/onboarding/horaires`) et étape 5 (`/onboarding/activation`) : la boutique est mise en ligne quand elle a des horaires et au moins un produit en ligne dans une catégorie visible. L'accueil `/app` affiche « En ligne » avec le lien de la vitrine.

**Client.** Vitrine `/[slug]` (thème publié, logo, horaires, catégories, produits), fiche produit `/[slug]/produit/[produit]` avec les choix et le prix en direct, panier `/[slug]/panier` conservé dans le navigateur par boutique, choix du jour et du créneau avec les places restantes, coordonnées, acceptation du paiement au retrait, page de suivi `/[slug]/commande/[jeton]`.

**Base.** Migration `20261129100000_commandes.sql` :

- `private.grille_creneaux` calcule les créneaux d'un jour dans le fuseau de la boutique, changements d'heure compris. Une fermeture supprime le jour, des horaires exceptionnels remplacent la semaine.
- `public.creneaux_disponibles` liste les créneaux réservables (délai de préparation, horizon, créneaux complets exclus), seulement pour une boutique publiée.
- `private.place_order` (enveloppe `public.place_order`, rôle service uniquement) : idempotence par clé, boutique publiée, droits de l'offre (paiement au retrait, 20 commandes par mois en Starter), coordonnées, créneau, produits, choix, prix relus en base, quantité maximale, réservation atomique du créneau, quotas journaliers, numéro `BOU-0001`, historique et deux notifications en file d'attente.
- `private.release_order_reservations` libère créneau et quotas ; `transition_order_status` l'appelle à l'annulation.
- `public.commande_publique` : suivi par jeton, sans email, téléphone ni nom de famille.
- `public.terminer_etape_horaires` et `public.publier_boutique`, réservées au propriétaire.

## Critères vérifiés

Parcours dans le navigateur avec « Boulangerie Exemple Fictive » et Supabase local :

- [x] `/onboarding` mène aux horaires. Plage lundi–samedi 7 h–13 h ajoutée ; une plage qui chevauche est refusée. Capacité 2 enregistrée. Fermeture du lundi 30 novembre « Inventaire » ajoutée.
- [x] Activation : les deux conditions sont prêtes. Avant publication, la vitrine répond « introuvable ». « Mettre ma boutique en ligne » publie et renvoie vers `/app`, qui affiche « En ligne ».
- [x] Vitrine affichée avec le thème et le logo. Un produit passé en ligne dans le catalogue apparaît aussitôt sur la vitrine.
- [x] Panier : 2 pains aux noix et 2 baguettes « Dorée », 15,80 €.
- [x] Créneaux proposés vendredi 27 à 12 h 57 : aucun aujourd'hui (plage terminée avec 30 minutes de préparation), pas de dimanche, pas de lundi 30 (fermé), puis mardi à jeudi. Chaque créneau affiche « 2 places ».
- [x] Commande sur samedi 7 h 15 : page « Merci Lucie ! », commande BOU-0001, « Reçue, en attente de confirmation », 15,80 € à payer au retrait. Le panier est vidé. La page porte `Referrer-Policy: no-referrer` et `X-Robots-Tag: noindex, nofollow`.
- [x] En base : statut `new`, `at_pickup`, 1580 centimes, téléphone `+33612345678`, commentaire conservé, lignes 650 et 140 centimes avec l'instantané « Cuisson : Dorée », créneau réservé 1 sur 2, notifications `commande_recue` au client et `nouvelle_commande` au commerçant, en attente.
- [x] Course au créneau : le formulaire affichait 7 h 15 « 1 place », la place a été prise en base avant l'envoi. Message « Ce créneau vient d'être complet. Choisissez-en un autre. », 7 h 15 retiré de la liste, saisie conservée.
- [x] Affichage mobile (390 px) de la vitrine et du panier.
- [x] `npx tsc --noEmit`, `npm run lint` : aucune erreur.
- [x] `npx vitest run` : 268 tests passés, dont 14 nouveaux (règles des choix, calcul du panier, regroupement des créneaux, schéma de commande).
- [x] `npm run test:db` : 163 tests pgTAP passés, dont 55 nouveaux. Droits d'exécution ; grille aux changements d'heure (mars et octobre 2027) ; fermetures et horaires exceptionnels ; commande nominale et numéro ; prix envoyé par le client ignoré ; instantané, historique et notifications ; idempotence ; capacité ; refus (produit brouillon, autre boutique, choix obligatoire, quantité maximale, conditions, créneau hors grille ou trop proche) ; quota journalier et libération à l'annulation ; prix d'établissement ; confirmation automatique ; 21e commande Starter refusée ; boutique hors ligne ; activation.
- [x] `npm run test:creneaux` (nouveau) : 20 commandes simultanées sur 5 places donnent 5 acceptées et 15 « créneau complet ». 5 envois simultanés avec la même clé donnent 1 commande et 1 place réservée.
- [x] `npm run test:isolation` : réussi, complété pour cette phase. Un visiteur et un commerçant ne peuvent pas appeler `place_order`. Le suivi par jeton ne renvoie ni email ni téléphone, un jeton inconnu ne renvoie rien. A ne peut pas publier la boutique de B. Les créneaux d'une boutique non publiée sont cachés.
- [x] `npm run test:essais` : 10 demandes simultanées, 1 essai accordé.
- [x] `npx next build` : compilation réussie. Les quatre routes de la vitrine et les nouvelles pages commerçant sont en rendu partiel.

## Écarts assumés

- **L'activation minimale (étape 5) est avancée de la phase 8 à la phase 6.** Sans elle, aucune vitrine n'est joignable. Elle ne fait que vérifier les horaires et un produit en ligne, puis publier. L'éditeur d'apparence reste la phase 8 ; la vitrine utilise le thème publié ou le thème par défaut.
- Les créneaux sont calculés, puis matérialisés dans `pickup_slots` à la première réservation (D6). À chaque réservation, la capacité de la ligne reprend le réglage courant de l'établissement.
- Le client choisit, le serveur décide : le formulaire n'envoie ni prix, ni `business_id`, ni `store_id`. La Server Action relit la boutique par son adresse, limite à 10 commandes par adresse IP en 10 minutes et 5 par email en une heure, puis appelle `place_order` avec le rôle service.
- Les emails ne partent pas encore : les notifications restent en file (`pending`) jusqu'à la phase 7.
- Next 16 refuse d'optimiser des images servies par une adresse privée. `images.dangerouslyAllowLocalIP` n'est activé qu'en développement avec Supabase local ; ce défaut, présent depuis la phase 5, cachait le logo en local.
- La vitrine est mise en cache (`"use cache"`, une heure) et invalidée par étiquette à chaque modification du catalogue, des horaires ou à la publication.

## Limites connues

- Aucun CAPTCHA sur la commande : Turnstile n'est pas encore configuré. Les limites de débit et l'idempotence sont en place.
- Pas d'interface pour des horaires exceptionnels : la base les gère, le commerçant ne peut saisir que des fermetures.
- Une indisponibilité de produit par établissement n'est pas lisible par le visiteur. La vitrine peut donc afficher un produit que `place_order` refusera, avec un message clair. Cela concerne le multi-établissements (phase 10).
- Une adresse de boutique inconnue ou non publiée affiche la page « introuvable » avec le code HTTP 200 : le rendu est envoyé en flux avant que la boutique soit lue. La page n'est pas indexée.
- Le droit `slot_capacity` de l'offre Starter n'est pas encore appliqué : la capacité est celle réglée par le commerçant.

## Ce qui n'a pas été fait, volontairement

- Tableau de bord des commandes et emails transactionnels Brevo : phase 7.
- Éditeur « Personnaliser ma boutique » : phase 8.
- Paiement en ligne Stripe : phase 9.
- Données de test : la boutique fictive garde une commande BOU-0001 (Lucie Fictive, `@example.test`). Aucune donnée client réelle. Rien n'a été commis.
