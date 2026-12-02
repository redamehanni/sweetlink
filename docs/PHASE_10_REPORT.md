# Sweet Link — Rapport de la phase 10

Date : 30/11/2026.

Une offre publiée produit une story Instagram 1080 × 1920 au style Scrap Cooking, sans saisie supplémentaire. Le commerçant la télécharge ou la partage depuis la page de l'offre. Le visuel ne montre que des données de la base, et la même offre donne toujours la même image.

## Périmètre livré

**Route.** `GET /[slug]/offre/[offre]/visuel` (`src/app/(boutique)/[slug]/offre/[offre]/visuel/route.tsx`) :

- PNG 1080 × 1920 rendu par `ImageResponse` (`next/og`), `Cache-Control: no-store`, nom de fichier `<boutique>-<offre>.png`.
- La lecture passe par la clé anonyme, comme la page publique de l'offre. La RLS ne laisse voir que les offres publiées, non clôturées et non terminées d'une boutique publique. Un brouillon, une offre clôturée, terminée ou archivée, une adresse inconnue ou invalide et une offre complète répondent 404.
- `?donnees=1` renvoie les données affichées, en JSON. Le test s'en sert pour les comparer à la base. Ces données sont déjà publiques sur la page de l'offre.

**Modèle** (`src/features/visuels/modele.ts`, pur et testé) :

- Titre selon l'intention : « Derniers du jour », « Happy hour », « Pour les N premiers » (N = limite de commandes, jamais les places restantes, qui changent à chaque commande).
- Sous-titre : nom de l'offre. Si le nom répète le titre, l'accroche de l'intention le remplace.
- Produits dans l'ordre de la vitrine, quatre au plus, puis « + N autres produits en offre ». Un produit masqué de la vitrine n'apparaît pas.
- Prix de l'offre et prix habituel (`reference_price_cents`) barré. Pastille de remise avec la plus forte remise ; « jusqu'à » quand les remises diffèrent.
- Phrase de retrait de `libelleFenetre`, calculée avec une date de référence fixe : jamais « aujourd'hui », donc rien ne dépend de l'heure de génération.
- Lien en deux lignes : adresse de la boutique (`NEXT_PUBLIC_APP_URL`), puis `/offre/<slug>`.
- Toujours le sticker du produit, même en mode photo : il n'y a ni photo distante à télécharger ni variation de rendu.

**Gabarit** (`src/features/visuels/gabarit.tsx`) : papier ivoire, ruban adhésif, titre en Playfair Display italique, sous-titre en Caveat, cartes papier légèrement inclinées, ticket de retrait en bas. Un accent par intention : vanille pour les invendus, rose poudré pour la happy hour, sauge pour les premiers acheteurs. Les cartes ont trois tailles, selon qu'il y a un, deux ou trois à quatre produits. Les 200 px du haut et du bas restent libres pour l'interface d'Instagram.

**Ressources** (`src/features/visuels/ressources.ts`) :

- Polices TTF statiques dans `src/features/visuels/polices/` (SIL OFL 1.1). Satori ne lit ni les polices variables ni le WOFF2 que fournit `next/font`.
- Stickers WebP convertis en PNG par `sharp`, que Satori exige, et gardés en mémoire. `sharp` était déjà utilisé par les scripts `stickers` et `textures`. Il passe en dépendance directe.
- Le traçage de Next inclut les polices, les stickers et les textures dans le bundle de la route (vérifié dans `route.js.nft.json`).

**Espace commerçant.** Carte « Visuel pour la story » sur `/app/campagnes/[id]`, pour une offre en cours ou programmée qui a encore des places :

- un aperçu ;
- « Télécharger le visuel » ;
- « Partager le visuel » (Web Share avec le fichier et le lien de l'offre), affiché seulement si l'appareil sait partager un fichier.

Si l'offre se ferme entre-temps, la carte l'indique au lieu d'afficher une image cassée.

## Critères de validation (VISION §4, phase 10)

| Critère | Résultat |
|---|---|
| Données du visuel = données en base | ✅ `npm run test:visuels` compare, pour trois offres, le nom, l'intention, la boutique, la ville, le lien, chaque produit (nom, prix de l'offre, prix habituel, ordre), le nombre de produits non affichés, la remise et la fenêtre de retrait aux lignes de `campaigns` et `campaign_items` lues avec la clé de service. Essai à rebours : un prix faussé de 5 centimes fait échouer le test |
| Visuel refusé pour une campagne non publiée | ✅ 404 pour un brouillon, une offre clôturée, complète ou archivée, une adresse inconnue ou invalide |
| Templates déterministes | ✅ Deux rendus successifs donnent le même SHA-256, pour les trois gabarits. Le serveur de développement et le build de production produisent le même fichier, octet pour octet |
| Export PNG 1080 × 1920 | ✅ En-tête PNG vérifié par le test (largeur, hauteur, `image/png`) |
| Partage du lien | ✅ Lien de l'offre (phase 9) et partage du visuel avec ce lien |

## Visuels générés

Enregistrés dans `docs/visuels/` :

- `happy-hour.png` : l'offre réelle « Happy hour du mardi » de la boutique locale (Baguette 1,10 € au lieu de 1,40 €, Pain aux noix 5,20 € au lieu de 6,50 €, jusqu'à −21 %) ;
- `invendus.png`, `premiers-acheteurs.png` et `happy-hour-un-produit.png` : générés par `npm run test:visuels -- --enregistrer` sur une boutique temporaire (« Maison Fournil »), supprimée après le test.

## Parcours vérifié

1. Page commerçant de « Happy hour du mardi » en émulation 360 px : la carte « Visuel pour la story » affiche l'aperçu (PNG 1080 × 1920 chargé), et le bouton de téléchargement fait 44 px. Le bouton de partage n'apparaît pas dans le navigateur de bureau, qui ne partage pas de fichier.
2. Clôture testée par le script, sur la boutique temporaire. Après « Clôturer », le visuel répond 404 et la page publique affiche « Cette offre est terminée ». Après archivage, le visuel répond toujours 404.

## Tests exécutés

| Suite | Résultat |
|---|---|
| `npm test` (Vitest) | 338 réussis, 1 ignoré (existant), dont 6 nouveaux pour le modèle du visuel |
| `npm run test:db` (pgTAP) | 263/263 |
| `npm run test:visuels` (nouveau) | Réussi |
| `npm run test:isolation`, `test:campagnes`, `test:creneaux`, `test:essais` | Réussis |
| `npm run lint`, `npm run typecheck` | Propres |
| `next build` | Réussi ; la route est dynamique |

Aucune migration dans cette phase. La CI gagne une étape : build, `next start`, puis `npm run test:visuels`.

## Points restants

- La CI n'a jamais tourné : rien n'a été poussé.
- Partage natif du fichier non essayé sur un vrai téléphone (iOS et Android). À faire au jalon pilote, avec la vraie WebView Instagram.
- Les produits en mode photo apparaissent avec leur sticker sur le visuel. Le choix est volontaire (rendu déterministe), et pourra être revu si les commerçants demandent leurs photos.
- `?donnees=1` est public. Il n'expose que ce que la page de l'offre montre déjà.
- Un seul format, la story. Le format publication (4:5) n'est pas prévu par la feuille de route.
