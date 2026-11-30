# Sweet Link — Rapport de la phase 3

Date : 26/11/2026.

Les six thèmes, le moteur de thèmes et la bibliothèque de stickers sont en place, avec une page interne de recette visuelle. Rien n'est relié à la base : l'éditeur commerçant est la phase 8, la boutique publique la phase 6. La phase 4 n'est pas commencée.

## Critères vérifiés

- [x] Six thèmes typés : Sweet Pink, Vanilla Cream, Choco Club, Strawberry Milk, Bakery Club, Pastry Studio. Chacun a sa palette, ses polices, sa forme et son style de bouton, son style de carte, sa navigation, son motif de fond et ses décorations.
- [x] Contraste WCAG AA (4,5:1) vérifié par test pour chaque thème (14 couples texte/fond), pour chaque accent autorisé, pour la palette de marque et pour les badges et alertes sur toutes les surfaces.
- [x] Schéma des préférences commerçant : listes fermées uniquement. Les tests refusent un accent étranger au thème, une clé CSS libre et un chemin de logo hors du dossier de l'entreprise. Une configuration invalide retombe sur la configuration par défaut.
- [x] 47 stickers produits générés, tous sous 8 Ko (le plus lourd : 7 166 octets). Une planche de contrôle a été relue visuellement ; les défauts trouvés (détails invisibles, croissant peu lisible) ont été corrigés.
- [x] 10 décorations qui prennent les couleurs du thème.
- [x] `resolveProductVisual` ne renvoie jamais de visuel vide (sticker du produit, puis de la catégorie, puis croissant).
- [x] Page `/fondations` vérifiée dans Chrome : six aperçus visuellement distincts, polices correctes par thème (styles calculés).
- [x] Atelier interactif vérifié dans le navigateur : passer à Choco Club change le thème, les couleurs, la police et le motif ; choisir l'accent Pistache change la couleur principale ; la forme carrée, la paire « Raffinée », la disposition en liste et la désactivation du motif s'appliquent à l'aperçu.
- [x] `npx tsc --noEmit`, `npx eslint .` : aucune erreur.
- [x] `npx vitest run` : 215 tests, 3 fichiers, tous passés.
- [x] `npx next build` : compilation réussie, `/fondations` statique.
- [x] `/fondations` est en `noindex` et interdite dans `robots.txt`.

## Incidents rencontrés pendant la vérification

- Le `clipPath` des stickers référençait un groupe par `<use>` : les détails étaient invisibles. Corrigé en recopiant les formes dans le `clipPath`.
- Badges illisibles sur fond cacao : fonds rendus opaques, test ajouté.
- Le serveur de développement servait un CSS ancien, sans les classes « soft ». Le build de production les contenait. Un redémarrage du serveur a suffi, ce n'était pas un défaut du code.
- L'avertissement d'hydratation vu dans le navigateur intégré vient des attributs `data-cursor-ref` ajoutés par l'outil d'automatisation, pas de l'application.

## Ce qui n'a pas été fait, volontairement

- Éditeur « Personnaliser ma boutique », brouillon et publication : phase 8.
- Lecture et écriture de `storefront_themes` : phases 6 et 8.
- Boutique publique, panier : phase 6.
- Mode photos : testé unitairement seulement. Aucune photo d'exemple, le stockage d'images arrive en phase 5.
- Qualité des illustrations : générées par script, cohérentes et légères, mais pas au niveau d'un illustrateur. Chaque fichier se remplace par identifiant, sans toucher au code.
- Tests visuels automatisés (comparaison de captures) : non mis en place, prévus avec les tests E2E en phase 15.
