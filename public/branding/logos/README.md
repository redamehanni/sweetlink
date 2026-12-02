# Logos Sweet Link

Les logos sont des dessins vectoriels autonomes, pas des recadrages des références. Le texte est vectorisé : aucun SVG ne dépend d’une police installée. Les PNG ont un vrai fond transparent, sans ombre, cadre ni halo.

## Palette (direction Maison)

| Nom | Hex | Rôle |
| --- | --- | --- |
| Ivoire | `#F6F1EA` | Intérieur du macaron et du ticket, texte des versions inversées |
| Encre chocolat | `#2A1C16` | Nom « Sweet Link », bord festonné du macaron, cadre du ticket, favicon |
| Bordeaux | `#6E2433` | Ruban, filets, étoiles et losanges |
| Encre douce | `#6B5A4F` | Mention en arc du macaron |
| Pierre | `#DDD2C4` | Pointillés décoratifs |

Le ruban est en aplat, sans reflet : `#4F1823` pour l’envers et les plis. Sur les versions inversées, il passe en vieux rose (`#C08A93`, envers `#A06F78`) pour rester visible sur le chocolat.

Typographie : Instrument Serif 400, « Sweet » en romain et « Link » en italique, comme la signature du site. Instrument Sans 600 pour la mention en arc. Les deux sont sous licence SIL Open Font License.

## Déclinaisons

| Fichier | PNG | Usage |
| --- | --- | --- |
| `sweet-link-primary` | 2048 × 832 | Logo principal : en-tête du site, documents, signature. Fonds clairs. |
| `sweet-link-primary-inverse` | 2048 × 832 | Même logo, nom en ivoire, pour les fonds chocolat ou foncés. |
| `sweet-link-seal` | 2048 × 2048 | Macaron signature : tampon « certifié », avatar Instagram, sticker, décoration. Se pose sur n’importe quel fond sans retouche. |
| `sweet-link-horizontal` | 2048 × 699 | Version compacte : barres de navigation, pieds de page, bandeaux étroits. Fonds clairs. |
| `sweet-link-horizontal-inverse` | 2048 × 699 | Version compacte pour les fonds foncés. |
| `sweet-link-ticket` | 2048 × 1504 | Étiquette vintage : sticker autonome, emballages, étiquettes de boîte, flyers. Se pose sur n’importe quel fond. |
| `sweet-link-favicon` | 512 × 512 | Favicon et icône d’application : disque festonné chocolat, « SL » ivoire. |

Le macaron, le ticket et le favicon portent leur propre fond : ils n’ont pas de version inversée. Le principal et l’horizontal n’ont pas de fond : sur un fond foncé, utiliser leur version `-inverse`.

## Tailles minimales

- **Macaron.** La mention « CLICK & COLLECT · ARTISANS » reste lisible à partir de 128 px. « sweet link » reste lisible jusqu’à 48 px. En dessous de 48 px, utiliser le favicon.
- **Favicon.** Lisible à 16 px.
- **Principal et horizontal.** Largeur minimale de 120 px.

Pour le favicon du site, le SVG suffit aux navigateurs récents. Le PNG 512 sert d’icône d’application et de source pour les tailles 180, 32 et 16 px.

## Zone de protection

Laisser autour de chaque logo une marge libre au moins égale à la hauteur du « e » de « Sweet ».

## Ne pas faire

- Recolorer, étirer, ajouter une ombre ou un contour.
- Poser le logo principal chocolat sur un fond foncé : utiliser la version inversée.
- Recomposer le texte avec une autre police.

## Régénérer

Les fichiers sont produits par `docs/branding/generateur/`, qui contient les scripts et les polices. Le générateur demande `opentype.js` (2.x) et `sharp`, installés hors du projet :

```bash
cd docs/branding/generateur
npm install --no-save --prefix . opentype.js@2 sharp
node composer.mjs   # SVG dans public/branding/logos
node exporter.mjs   # PNG transparents + contrôle de l’alpha
node planche.mjs    # docs/branding/planche-validation-logos.png
```

## Dans l’application

Le composant `Marque` (`src/components/brand/marque.tsx`) affiche ces fichiers : version horizontale dans les en-têtes et les pieds de page, principale sur les pages de connexion et d’inscription, macaron dans le bandeau final de l’accueil. `src/app/favicon.ico`, `icon.svg` et `apple-icon.png` sont tirés du favicon.
