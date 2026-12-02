# Logos Sweet Link

Les logos sont des dessins vectoriels autonomes, pas des recadrages des références. Le texte est vectorisé : aucun SVG ne dépend d’une police installée. Les PNG ont un vrai fond transparent, sans ombre, cadre ni halo.

## Palette

| Nom | Hex | Rôle |
| --- | --- | --- |
| Crème | `#FFF3E5` | Intérieur du macaron et du ticket, texte des versions inversées |
| Framboise | `#D77F91` | Ruban, bord festonné, filets |
| Chocolat | `#49332F` | Nom « sweet link », cadre du ticket |
| Rose poudré | `#EBC3C5` | Pointillés décoratifs |
| Caramel | `#C68F61` | Losanges du ticket |

Le ruban utilise aussi deux nuances dérivées de la framboise : `#B8636F` pour l’envers et les plis, `#F2D3D6` pour le reflet satiné.

Typographie : Fraunces 800 (optical size 144, SOFT 100) pour « sweet link », DM Sans 600 pour la mention en arc. Les deux sont sous licence SIL Open Font License.

## Déclinaisons

| Fichier | PNG | Usage |
| --- | --- | --- |
| `sweet-link-primary` | 2048 × 938 | Logo principal : en-tête du site, documents, signature. Fonds clairs. |
| `sweet-link-primary-inverse` | 2048 × 938 | Même logo, nom en crème, pour les fonds chocolat ou foncés. |
| `sweet-link-seal` | 2048 × 2036 | Macaron signature : tampon « certifié », avatar Instagram, sticker, décoration. Se pose sur n’importe quel fond sans retouche. |
| `sweet-link-horizontal` | 2048 × 622 | Version compacte : barres de navigation, pieds de page, bandeaux étroits. Fonds clairs. |
| `sweet-link-horizontal-inverse` | 2048 × 622 | Version compacte pour les fonds foncés. |
| `sweet-link-ticket` | 2048 × 1554 | Étiquette vintage : sticker autonome, emballages, étiquettes de boîte, flyers. Se pose sur n’importe quel fond. |
| `sweet-link-favicon` | 512 × 512 | Favicon et icône d’application : macaron simplifié avec « sl ». |

Le macaron, le ticket et le favicon portent leur propre fond crème : ils n’ont pas de version inversée. Le principal et l’horizontal n’ont pas de fond : sur un fond foncé, utiliser leur version `-inverse`.

## Tailles minimales

- **Macaron.** La mention « CLICK & COLLECT · ARTISANS » reste lisible à partir de 128 px. « sweet link » reste lisible jusqu’à 48 px. En dessous de 48 px, utiliser le favicon.
- **Favicon.** Lisible à 16 px.
- **Principal et horizontal.** Largeur minimale de 120 px.

Pour le favicon du site, le SVG suffit aux navigateurs récents. Le PNG 512 sert d’icône d’application et de source pour les tailles 180, 32 et 16 px.

## Zone de protection

Laisser autour de chaque logo une marge libre au moins égale à la hauteur du « s » de « sweet ».

## Ne pas faire

- Recolorer, étirer, ajouter une ombre ou un contour.
- Poser le logo principal chocolat sur un fond foncé : utiliser la version inversée.
- Recomposer le texte avec une autre police.

## Régénérer

Les fichiers sont produits par `docs/branding/generateur/`, qui contient les scripts et les polices. Le générateur demande `opentype.js` (2.x) et `sharp`, installés hors du projet :

```bash
cd docs/branding/generateur
npm install --no-save opentype.js@2 sharp
node composer.mjs   # SVG dans public/branding/logos
node exporter.mjs   # PNG transparents + contrôle de l’alpha
node planche.mjs    # docs/branding/planche-validation-logos.png
```
