# Sweet Link — Direction artistique et design system

> **Direction en vigueur depuis le 02/12/2026 : Maison (§12).** Elle remplace Scrap Cooking (27/11/2026). Les §1 à §11 décrivent la palette et les thèmes précédents, archivés mais conservés.

> La palette « pastel gourmande » (rose / beige / blanc / marron) du second brief **remplace** la palette indicative initiale. Le vert doux #78866B est conservé comme couleur fonctionnelle « succès ».
> La phase 2 a posé les jetons et les primitives (boutons, champs, cartes, modales, badges, chargement, erreurs). La phase 3 a ajouté les échelles de couleur, les six thèmes, le moteur de thèmes et les stickers. Ce qui a été réellement construit, et les écarts avec ce document, sont au §11.

## 1. Palette de marque (tokens primitifs)

| Famille | Token | Hex | Usage typique |
|---|---|---|---|
| Rose | `--sl-rose-dragee` | `#F7E3E3` | fonds doux |
| | `--sl-rose-poudre` | `#EFC9C4` | surfaces, badges |
| | `--sl-rose-bonbon` | `#E8A3AE` | boutons, accents (texte chocolat dessus, jamais blanc) |
| Beige | `--sl-beige-creme` | `#F5ECDD` | fonds de section |
| | `--sl-beige-vanille` | `#F4E6C6` | surfaces chaudes |
| | `--sl-beige-biscuit` | `#E3CBA3` | bordures, séparateurs |
| Blanc | `--sl-blanc-casse` | `#FBF8F3` | fond principal |
| | `--sl-blanc-chantilly` | `#FFFCF7` | cartes |
| | `--sl-blanc-ivoire` | `#FAF5EA` | variante de carte |
| Marron | `--sl-brun-chocolat` | `#4A2F26` | texte principal, titres |
| | `--sl-brun-noisette` | `#8A5D41` | texte secondaire |
| | `--sl-caramel` | `#C1875A` | accents, prix |
| | `--sl-brun-biscuit` | `#A9805C` | icônes, traits d'illustration |

Chaque couleur est déclinée en échelle 50 → 900 (générée en OKLCH pour une progression perceptuelle régulière).

**Couleurs fonctionnelles** (désaturées, cohérentes avec l'univers) :

| État | Token | Hex |
|---|---|---|
| Succès | `--sl-success` | `#6F8A62` |
| Erreur | `--sl-error` | `#B9534A` |
| Avertissement | `--sl-warning` | `#C99A3E` |
| Information | `--sl-info` | `#6A88A0` |
| Indisponible | `--sl-unavailable` | `#B3A79C` |

Règle d'accessibilité : tout couple texte/fond respecte le contraste WCAG AA (4,5:1, ou 3:1 pour les grands textes). Un test unitaire vérifie chaque thème et chaque combinaison de couleurs proposée au commerçant.

## 2. Tokens sémantiques

Les composants n'utilisent **jamais** les primitives directement, uniquement des tokens sémantiques que le thème actif redéfinit :

```
--color-bg, --color-bg-muted, --color-surface, --color-surface-raised,
--color-text, --color-text-muted, --color-heading, --color-price,
--color-primary, --color-primary-fg, --color-secondary, --color-secondary-fg,
--color-border, --color-focus, --color-badge, --color-badge-fg,
--radius-card, --radius-button, --radius-input, --border-width, --shadow-card,
--font-display, --font-body, --tracking-display, --heading-case
```

Tailwind v4 les expose via `@theme inline` (`bg-surface`, `text-heading`, `rounded-card`…). Un même composant s'affiche différemment selon le thème, sans duplication.

## 3. Typographie

Sélection limitée, chargée par `next/font` (auto-hébergée, sans requête Google côté client, `preload` seulement pour la paire active).

| Rôle | Police | Caractère |
|---|---|---|
| Marque Sweet Link (titres) | **Fraunces** (axes « soft » et « wonk ») | éditoriale, gourmande |
| Marque Sweet Link (texte) | **DM Sans** | très lisible |
| Option thème | Playfair Display | classique, élégante |
| Option thème | Young Serif | rétro, chaleureuse |
| Option thème | Bricolage Grotesque | généreuse, moderne |
| Option thème | Instrument Serif | contemporaine, raffinée |
| Option texte | Nunito Sans, Work Sans | rondeur / sobriété |

Échelle typographique fluide (`clamp`), 6 niveaux : display, h1, h2, h3, body, caption.

## 4. Composants de base (Phase 2)

Bouton (primary, secondary, ghost, danger ; tailles sm/md/lg ; formes pill/rounded/square pilotées par le thème), Input, Textarea, Select, Switch, Checkbox, RadioCard, Card, Badge (statuts de commande colorés), Tabs, Navigation horizontale à défilement, Bottom sheet (mobile) / Dialog (desktop), Toast (sonner), Skeleton, EmptyState illustré, Stepper (onboarding), PriceTag, QuantityStepper, StickyCartBar.

Les zones tactiles font au minimum 44 × 44 px. Le focus est toujours visible. `prefers-reduced-motion` est respecté.

## 5. Bibliothèque d'illustrations « stickers gourmands »

### Style

- Contour irrégulier dessiné à la main (trait brun biscuit, épaisseur variable) et liseré blanc « découpe sticker ».
- Aplats pastel avec 1 ou 2 ombres plates, sans dégradé.
- Petite texture granuleuse appliquée par un motif SVG partagé (aucun filtre coûteux par image).
- Cadrage carré 512 × 512, sujet centré, poids cible < 8 Ko par fichier.

### Organisation

```
public/illustrations/<categorie>/<illustration_id>.svg
src/illustrations/registry.ts  → { id, category, label, tags[], aliases[] }
```

### Inventaire (47 stickers produits + 10 décorations)

| Catégorie | `illustration_id` |
|---|---|
| Boulangerie | `baguette_classic`, `baguette_tradition`, `pain_campagne`, `pain_complet`, `pain_cereales`, `pain_seigle`, `pain_mie`, `petit_pain` |
| Viennoiseries | `croissant_classic`, `pain_chocolat`, `pain_raisins`, `brioche`, `brioche_individuelle`, `chausson_pommes`, `chouquette`, `pain_suisse` |
| Pâtisseries | `eclair_chocolat`, `eclair_cafe`, `millefeuille`, `flan`, `tarte_fraises`, `tarte_citron`, `macaron`, `paris_brest`, `religieuse`, `opera`, `entremets`, `donut`, `cookie`, `brownie`, `cupcake` |
| Gâteaux et commandes spéciales | `gateau_anniversaire`, `number_cake`, `piece_montee`, `galette_rois`, `buche_noel` |
| Snacking | `sandwich`, `quiche`, `croque_monsieur`, `pizza`, `salade` |
| Boissons | `cafe`, `the`, `jus_orange`, `chocolat_chaud`, `eau`, `soda` |
| Décorations | `sprinkle`, `etoile`, `coeur`, `epi_ble`, `fraise`, `fouet`, `ruban`, `fleur`, `pepite`, `ornement` (thématisables, composants React, voir §11) |

Chaque produit de la bibliothèque préconfigurée est relié à un `illustration_id`. Les variantes sans dessin dédié (panini, tarte familiale…) pointent vers l'illustration la plus proche, et chaque catégorie possède un sticker par défaut.

> **Limite à connaître.** Ces SVG seront dessinés en code : stylisés, cohérents et légers, mais ils n'auront pas le niveau d'un illustrateur professionnel. L'architecture par identifiant permet de remplacer chaque fichier par une version commandée à un illustrateur sans toucher au code. C'est l'investissement que je recommande avant un lancement commercial.

## 6. Modes d'affichage des produits

Réglage boutique `product_display_mode` : `illustrations` | `photos` | `hybrid`, combiné au réglage produit `image_mode` (`auto` | `illustration` | `photo`).

Fonction unique `resolveProductVisual(product, displayMode)` :

| Mode boutique | Résultat |
|---|---|
| `illustrations` | sticker du produit → sticker de la catégorie |
| `photos` | photo principale → sticker du produit → sticker de la catégorie |
| `hybrid` | choix du produit (`photo` / `illustration`) ; `auto` = photo si elle existe, sinon sticker |

Le visuel est toujours non vide (repli final : sticker de catégorie). Un composant unique `<ProductVisual>` rend le sticker (fond teinté par le thème, léger tilt) ou la photo (`next/image`, ratio fixe 4:5 ou 1:1 selon la carte).

## 7. Moteur de thèmes

### Définition d'un thème (code, typé)

```ts
type ThemePreset = {
  id: 'sweet_pink' | 'vanilla_cream' | 'choco_club' | 'strawberry_milk' | 'bakery_club' | 'pastry_studio'
  name: string
  colors: SemanticColors            // valeurs des tokens sémantiques
  allowedAccents: AccentOption[]    // couleurs principale/secondaire autorisées au commerçant
  typography: { display: FontId; body: FontId; headingCase: 'normal' | 'uppercase' }
  buttons: { shape: 'pill' | 'rounded' | 'square'; style: 'solid' | 'outline' | 'stamp' }
  cards: { style: 'soft' | 'outlined' | 'ticket' | 'polaroid' | 'minimal'; radius: number; imageRatio: '1:1' | '4:5' }
  background: { pattern: 'none' | 'dots' | 'gingham' | 'kraft' | 'sprinkles'; tone: string }
  navigation: 'pills' | 'underline' | 'dotted' | 'stickers' | 'text'
  decorations: DecorationId[]       // décorations par défaut
  defaultDisplayMode: 'illustrations' | 'photos' | 'hybrid'
}
```

### Préférences commerçant (base, validées par Zod)

```ts
type StorefrontConfig = {
  themeId, accentPrimary?, accentSecondary?,    // pris parmi allowedAccents
  buttonShape?, fontPairId?,                    // parmi une liste fermée
  displayMode, layout: 'grid' | 'list', cardSize: 'compact' | 'comfortable',
  showDescriptions: boolean, featuredProductIds: uuid[], categoryOrder: uuid[],
  decorations: { enabled: boolean; items: DecorationId[]; titleOrnament: OrnamentId | null; pattern: boolean },
  coverPath?, logoPath?
}
```

`resolveTheme(preset, config)` produit un objet de tokens CSS, appliqué en `style` sur la racine de la boutique. **Aucune propriété CSS libre** n'est acceptée : uniquement des valeurs issues de listes fermées.

Ajouter un thème revient à créer un fichier dans `src/themes/presets/` et à l'enregistrer dans `registry.ts`.

### Les six thèmes : ce qui les distingue réellement

| Thème | Fond | Cartes | Boutons | Typo titres | Navigation | Décor | Mode par défaut |
|---|---|---|---|---|---|---|---|
| Sweet Pink (emblème) | rose dragée, motif sprinkles discret | crème, arrondies, liseré rose | pill rose bonbon | Fraunces soft | pastilles | stickers cœur / étoile | illustrations |
| Vanilla Cream | vanille unie | blanc cassé, bord fin biscuit | rounded, contour noisette | Playfair Display | soulignée | épis de blé fins | hybride |
| Choco Club | brun cacao (mode sombre chaud) | crème très arrondies, ombre plate | pill caramel | Bricolage Grotesque, gras | stickers | pépites, cookies, touches roses | illustrations |
| Strawberry Milk | blanc laiteux, vichy rose | blanches, bord rose, ratio 1:1 | pill rose fraise | Young Serif | pastilles | fraises, fleurs | illustrations |
| Bakery Club | kraft beige texturé | style étiquette (ticket dentelé) | square « tampon » | Young Serif en capitales | soulignée en pointillés | ornements rétro, épis | hybride |
| Pastry Studio | ivoire, sans motif | minimales, grandes images 4:5 | square fin, outline | Instrument Serif | texte simple | aucun / très discret | photos |

## 8. Éditeur « Personnaliser ma boutique »

- Desktop : options à gauche, prévisualisation à droite. Mobile : onglets Options / Aperçu.
- La prévisualisation est une **iframe** qui affiche la vraie page boutique (`/app/personnaliser/preview`) avec la configuration de brouillon. Elle utilise les mêmes composants que la boutique publique, donc le rendu est identique, et les media queries mobiles s'appliquent réellement à 390 px.
- Les modifications non enregistrées sont envoyées à l'iframe par `postMessage` : le rendu est instantané sans écriture en base.
- **Enregistrer** écrit le brouillon. **Annuler** revient au dernier brouillon enregistré. **Prévisualiser sur mobile** bascule l'iframe en 390 px et affiche un QR code vers un lien d'aperçu signé et temporaire. **Publier les modifications** copie le brouillon vers la version publiée et invalide le cache de la boutique.
- La boutique publique ne lit que la version publiée.

## 9. Animations

Apparition douce des cartes (fondu + 8 px, en cascade limitée aux 8 premières), « pop » du badge panier à l'ajout, bouton qui confirme visuellement (coche 600 ms), transitions de bottom sheet. Uniquement en CSS / View Transitions. Désactivées avec `prefers-reduced-motion`.

## 10. Supports QR et marketing

Le QR code (SVG, correction d'erreur élevée) est entouré d'un cadre aux couleurs du thème de la boutique, avec le logo, le nom et le slogan « Commandez ici, récupérez sans attendre. ». Formats proposés : PNG carré 1080 × 1080 (Instagram), PDF A5 imprimable, SVG brut.

## 11. Mise en œuvre (phase 3)

### Fichiers

```
src/lib/color/contrast.ts          calcul du contraste WCAG, mélange de couleurs
src/themes/types.ts                listes fermées (thèmes, polices, formes, styles, motifs, décorations)
src/themes/fonts.ts                8 polices, 5 paires (gourmande, classique, retro, genereuse, raffinee)
src/themes/accents.ts              11 accents communs (5 pastel, 6 profonds)
src/themes/presets/*.ts            les six thèmes
src/themes/registry.ts             registre, thème par défaut sweet_pink
src/themes/schema.ts               schéma Zod des préférences, lecture tolérante (lireConfig)
src/themes/resolve.ts              resolveTheme(config) → variables CSS + attributs data-*
src/app/fonts.ts                   chargement next/font des 8 polices
src/illustrations/registry.ts      47 stickers, catégories, alias
src/illustrations/resolve-visual.ts resolveProductVisual
src/components/brand/              Decoration, ProductVisual
src/components/storefront/         ThemeRoot, CategoryNav, ProductCard
scripts/illustrations.mts          générateur des SVG (npm run illustrations)
src/app/fondations/                page interne de recette visuelle (noindex, interdite dans robots.txt)
```

### Fonctionnement du moteur

- `resolveTheme(config)` lit le thème, applique les réglages autorisés et renvoie un objet `style` (variables `--bg`, `--primary`, `--sl-radius-button`, `--theme-font-display`…) et des attributs `data-theme`, `data-button-style`, `data-card-style`, `data-nav-style`, `data-pattern`, `data-layout`, `data-card-size`. `ThemeRoot` les pose sur un conteneur `.sl-theme`.
- Les variations de forme (bouton tampon, carte ticket ou polaroid, navigation en pointillés, motifs vichy, kraft, sprinkles, points) sont des règles CSS ciblant ces attributs, dans `globals.css`. Aucun CSS ne vient du commerçant.
- `lireConfig(valeur)` valide une configuration lue en base. Si elle est invalide (ancienne version, valeur supprimée), la boutique affiche la configuration par défaut du thème au lieu de casser. `STOREFRONT_SCHEMA_VERSION = 1` correspond à `storefront_themes.schema_version`.
- Un accent qui n'appartient pas au thème choisi est refusé par le schéma.

### Écarts avec la phase 1

- **47 stickers produits**, pas 40 : l'inventaire du §5 en listait déjà 47. Le chiffre 40 de la feuille de route était faux.
- **10 décorations** au lieu de 7 : `fleur`, `pepite` et `ornement` sont ajoutées, car Strawberry Milk, Choco Club et Bakery Club les annonçaient au §7.
- Les décorations sont des **composants React en SVG inline**, pas des fichiers : elles prennent les couleurs du thème (`--primary`, `--secondary`, `--price`). Les stickers produits restent des fichiers statiques, comme prévu.
- Navigation : deux styles ajoutés, `dotted` (Bakery Club) et `text` (Pastry Studio), que le tableau des thèmes décrivait déjà.
- Nouveaux jetons `--on-bg` et `--on-bg-muted` : texte posé directement sur le fond de page. Indispensable pour Choco Club, dont le fond est sombre et les cartes claires.
- Jetons `--sticker-bg` (fond derrière un sticker) et `--pattern-color` (couleur du motif).
- Pour tenir le contraste AA, deux jetons de marque sont plus foncés que la palette : `--text-muted` `#7A4F38` (au lieu de noisette `#8A5D41` sur certains fonds) et `--price` `#93592F` (le caramel `#C1875A` ne passe pas 4,5:1 sur crème). Le caramel reste une couleur d'accent et d'illustration.
- Badges et alertes : fonds « soft » opaques (`color-mix` avec la surface) au lieu de transparences, sinon illisibles sur Choco Club.
- La texture grain est un motif SVG **par fichier**, pas partagé : un SVG chargé par `<img>` ne peut pas référencer un motif extérieur.
- Les SVG sont produits par un script (`npm run illustrations`) et non dessinés à la main. Le script refuse un fichier de plus de 8 Ko ou un identifiant en double. Le plus lourd fait 7 166 octets.

### Ce qui n'est pas encore branché

- Aucune lecture ni écriture de `storefront_themes` : l'éditeur (phase 12, branding léger) et la boutique publique (phase 6) le feront avec `lireConfig` et `resolveTheme`.
- Le mode photos n'est vérifié que par les tests unitaires : aucun produit d'exemple n'a de photo, et le stockage d'images arrive en phase 5.
- `illustration_id` est un `text` en base, sans contrainte. La validation se fait côté application (`trouverIllustration`, qui gère aussi les alias) : un identifiant inconnu retombe sur le sticker de la catégorie, puis sur le croissant.

## 12. Maison (direction en vigueur)

Maison de boulangerie-pâtisserie, registre éditorial : fond ivoire uni, encre chocolat, un seul accent bordeaux, titres en serif fin, filets d'un pixel, angles presque droits, aucune ombre. Le produit et la photo portent la gourmandise ; l'interface reste en retrait. Pas de ruban adhésif, de tampon, d'écriture manuscrite, de papier texturé ni de sticker décoratif.

### Palette

| Nom | Token CSS | Hex | Usage |
|---|---|---|---|
| Ivoire | `--sl-ivoire` | #F6F1EA | fond de page, `themeColor` |
| Lin | `--sl-lin` | #EDE6DC | fonds atténués, encarts |
| Pierre | `--sl-pierre` | #DDD2C4 | filets, bordures |
| Blanc cassé | `--sl-blanc` | #FFFDF9 | cartes, reçus, champs |
| Encre | `--sl-encre` | #2A1C16 | texte, titres, bouton principal, bandeau de vitrine |
| Encre douce | `--sl-encre-douce` | #6B5A4F | texte secondaire, surtitres |
| Bordeaux | `--sl-bordeaux` | #6E2433 | accent unique : onglet actif, mention d'offre, compteur |
| Olive | `--sl-olive` | #4C5338 | accent possible d'une boutique |

Les vignettes d'illustration reposent sur un fond pierre clair (#F1EBE3) en `mix-blend-mode: multiply`, qui efface le liseré blanc des stickers. États : succès olive, erreur brique, attente ocre, information encre douce. Tous les couples texte/fond passent l'AA, vérifié par `themes.test.ts`.

### Typographie

- Titres : Instrument Serif 400, italique pour un mot mis en valeur. Jamais de gras sur la serif.
- Interface et texte : Instrument Sans (police variable), 400 à 600.
- Surtitres (`.sl-surtitre`) : petites capitales espacées, 0,72 rem, encre douce. Ils annoncent une section au lieu d'un pictogramme.
- Échelle : `--text-display`, `--text-h1`, `--text-h2`, `--text-h3` en `clamp()`, corps à 1 rem. Champs à 16 px minimum.
- Stories : instances statiques TTF des deux mêmes polices dans `src/features/visuels/polices/`.

### Formes et composants

| Élément | Règle |
|---|---|
| Bouton | 4 px d'arrondi, principal plein encre, secondaire au trait encre, fantôme souligné au survol ; 44 px minimum |
| Carte (`.sl-carte`) | filet pierre de 1 px, 6 px d'arrondi, fond blanc cassé, aucune ombre |
| Reçu (`Recu`, `RecuSeparateur`) | carte simple et filets : panier, confirmation, suivi |
| Badge | étiquette rectangulaire de 3 px, 0,72 rem demi-gras |
| Onglets (vitrine, espace commerçant) | texte seul, filet bordeaux sous l'onglet actif (`aria-current`) |
| Carte produit | filet, visuel carré, nom et prix en sans 0,95 rem, bouton rond de 44 px cerclé |

### Logos

Les logos de `public/branding/logos/` sont dessinés à la direction Maison : Instrument Serif, ruban bordeaux en aplat, encre chocolat. `Marque` les affiche (horizontal dans les en-têtes, principal sur l’authentification, macaron sur l’accueil) ; favicon et icône d’application en dérivent. Détails et régénération dans `public/branding/logos/README.md`.

### Écrans

- Accueil (`/`) : univers pastel gourmand propre à la page de présentation, décrit plus bas.
- Vitrine : sans couverture, bandeau encre avec logo, surtitre et nom en serif ivoire ; avec couverture, photo pleine largeur et logo en chevauchement. Infos pratiques en liste de définitions, horaires repliables, onglets de catégories collants.
- Fiche produit, panier, confirmation et suivi : mêmes filets et reçus, étapes numérotées par surtitre.
- Espace commerçant, connexion, inscription, onboarding, erreurs : même vocabulaire, aucune décoration.
- `/fondations` : page interne de recette visuelle (composants et connexion à la base), non indexée.

### Page d'accueil

La page de présentation (`/`) a son propre univers, plus démonstratif que l'application : rose poudré, volumes arrondis éclairés, socles roses, cartes flottantes. Il ne s'applique qu'à elle.

- Palette : crème ivoire `#FFF8F0`, rose poudré `#F0D8D9`, rose clair `#FBEAEC`, framboise `#D77F91`, framboise profonde `#C94F70`, chocolat `#49332F`, beige rosé `#E9DED5`, blanc chaud `#FFFCFA`. Jetons `--sl-*` dans `globals.css`, classes Tailwind `bg-rose-clair`, `text-chocolat`, `text-framboise-encre`… Le texte surligné utilise `#A93A59`, la framboise profonde n'atteignant pas le contraste requis sur rose.
- Styles : `src/app/accueil.css`, importé par la page seule, classes préfixées `sl-acc-` dans la couche `components` (les utilitaires Tailwind restent prioritaires). Titres Fraunces, texte DM Sans.
- Composants : `src/components/accueil/` (en-tête avec menus et tiroir mobile, scène du héros, sélection glissante, carrousel, révélations au défilement, parallaxe).
- Scène du héros : fond `public/accueil/scene.webp`, téléphones dessinés en HTML et dimensionnés en unités de conteneur (`cqw`). Les illustrations sur fond blanc (`public/accueil/*.webp`) se fondent dans les surfaces roses par `mix-blend-mode: multiply`, posé sur l'élément transformé le plus haut.
- Mouvement : entrées en CSS, révélations par IntersectionObserver (le contenu reste visible sans JavaScript), flottements lents, parallaxe au pointeur fin seulement. `prefers-reduced-motion` coupe tout, y compris la démo automatique du parcours.

### Thèmes archivés

`THEMES` contient toujours les thèmes précédents, Scrap Cooking compris : les configurations enregistrées restent valides. `THEMES_VISIBLES` ne contient que `maison`. `configAffichee()` affiche une boutique enregistrée sur un thème archivé avec Maison, en gardant ses choix propres (logo, couverture, mise en page, descriptions, mise en avant, ordre des catégories) ; le mode « illustrations seules » y devient « hybride », sans écriture en base. Les textures papier, rubans, tampons et stickers décoratifs de Scrap Cooking ont été retirés du code.

### Illustrations

Les illustrations produits (`public/illustrations/`) sont inchangées : mêmes fichiers, mêmes identifiants, mêmes associations. Elles servent de repli quand un produit n'a pas de photo.
