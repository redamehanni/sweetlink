# Sweet Link — Rapport de la phase 5

Date : 26/11/2026.

Le commerçant importe un catalogue d'exemple, confirme ses prix, crée ses propres catégories et produits, ajoute des choix, des photos et le logo de la boutique. Toutes les écritures passent par sa session Supabase. La phase 6 n'est pas commencée.

## Périmètre

Sept catégories et 24 produits fictifs (pains, viennoiseries, pâtisseries, snacking, boissons, saisons, commandes spéciales). Les prix copiés sont des exemples. Un produit importé reste en brouillon avec `needs_review` tant que le commerçant ne confirme pas le prix. Un second import n'ajoute rien.

L'étape 3 de l'onboarding (`/onboarding/catalogue`) est ouverte. Après la création de la boutique, la redirection explicite reste `/onboarding/essai`. Ensuite, `/onboarding` mène au catalogue tant que `onboarding_step` est inférieur à 4, puis à `/app`. « Continuer vers mon espace » avance le propriétaire à l'étape 4. Les horaires et l'activation restent « bientôt ».

Le mode d'affichage de toute la boutique reste la phase 8. Chaque produit enregistre déjà `image_mode` (`auto`, `illustration`, `photo`). L'aperçu commerçant utilise le mode hybride.

## Critères vérifiés

Parcours dans le navigateur, connecté à « Boulangerie Exemple Fictive », avec Supabase local :

- [x] Catalogue vide, puis import : 7 catégories et 24 produits, tous en brouillon avec « Prix à confirmer » (baguette 1,30 €, tradition 1,60 €, campagne 4,80 €, croissant 1,40 €, éclair 3,80 €, tarte 22,00 €, galette 28,00 €, gâteau 35,00 €, number cake 45,00 €). La baguette a les valeurs de cuisson « Bien cuite » et « Pas trop cuite », allergène gluten coché.
- [x] Mise en ligne sans la case de confirmation : message « Confirmez le prix avant de mettre le produit en ligne. Le prix d'exemple n'est pas le vôtre. » La base reste `draft`, `needs_review`, prix d'exemple.
- [x] Baguette confirmée à 1,40 € et passée en ligne : `active`, `needs_review` faux, 140 centimes, gluten conservé. Le produit en ligne n'a plus de bouton de suppression.
- [x] Valeur « Dorée » ajoutée à la cuisson. Photo PNG envoyée, principale, chemin `businesses/{id}/produits/...`.
- [x] Catégorie « Spécialités maison » et produit « Pain aux noix » à 6,50 €, créé en brouillon sans « Prix à confirmer » (le commerçant a saisi le prix).
- [x] Logo PNG enregistré, message « Logo enregistré. », image affichée, chemin `businesses/{id}/logo/...`.
- [x] Second import : « Le catalogue d'exemple est déjà dans votre boutique. » Toujours 25 produits et 8 catégories.
- [x] « Continuer vers mon espace » : `onboarding_step` passe à 4 et la page arrive sur `/app`. Un nouvel appel à `/onboarding` renvoie vers `/app`.
- [x] Accueil : « 25 produits, dont 1 en ligne et 23 prix à confirmer. »
- [x] « Descendre » sur la baguette : elle passe après la tradition, dans la page et dans `position`.
- [x] `npx tsc --noEmit`, `npm run lint` : aucune erreur.
- [x] `npx vitest run` : 254 tests passés (5 nouveaux : prix saisis avec virgule, point ou symbole euro, et contrôle des octets JPEG, PNG, WebP).
- [x] `npm run test:db` : 108 tests pgTAP passés, dont 20 nouveaux. Un employé ne peut pas importer. Le propriétaire copie tous les modèles. Le second import ajoute 0 catégorie. Tout est brouillon et à revoir. La baguette vaut 130 centimes. Les commandes spéciales ont le bon type. Activer sans confirmation échoue (`products_review`). Un prix confirmé peut passer en ligne. Une autre boutique ne voit rien. L'anonyme ne voit aucun brouillon, et un seul produit actif une fois la boutique publiée. Un chemin de photo ou de logo hors de la boutique est refusé. Un employé ne peut pas avancer l'onboarding. Le propriétaire passe à l'étape 4.
- [x] `npm run test:isolation` : isolation par l'API réussie.
- [x] `npm run test:essais` : 10 demandes simultanées, 1 essai accordé.
- [x] `npx next build` : compilation réussie. `/app`, `/app/catalogue`, `/app/catalogue/[produit]` et `/onboarding/catalogue` en rendu partiel.

## Écarts assumés

- L'esquisse nommait `private.seed_business_catalog`. La fonction livrée est `public.import_catalog_template`, en `security invoker`, pour que la RLS s'applique. Elle copie toute la bibliothèque. Un verrou transactionnel empêche deux imports simultanés de la même boutique.
- `avancer_onboarding` est en `security definer` parce que le propriétaire n'a pas le droit de modifier `onboarding_step`. Elle ne fait que passer le propriétaire de l'étape courante à 4, jamais à 5.
- `definir_image_principale` est en `security invoker`.
- `is_customizable` est conservé sur le modèle. Le gâteau et le number cake arrivent avec une option texte. La table `products` n'a pas cette colonne.
- Les chemins de logo, de couverture et de photo doivent commencer par `businesses/{id de la boutique}/`.
- Le corps des Server Actions est porté à 6 Mo (`experimental.serverActions.bodySizeLimit`), le seau restant limité à 5 Mo. Les octets sont revérifiés (JPEG, PNG, WebP) avant l'envoi.

## Ce qui n'a pas été fait, volontairement

- Vitrine publique, panier, commande et créneaux : phase 6.
- Mode d'affichage de toute la boutique (illustrations, photos, hybride) : phase 8. Le réglage par produit est déjà enregistré.
- Horaires, retraits et activation : étapes 4 et 5, phases 6 et 8.
- Nouvelle tentative automatique Sirene et examen des dossiers : hors catalogue.
- Aucune donnée client réelle. Rien n'a été commis.
