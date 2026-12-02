# Sweet Link — Direction artistique et design system

> **Direction en vigueur depuis le 27/11/2026 : Scrap Cooking (§12).** Les §1 à §11 décrivent la palette et les six thèmes précédents, archivés mais conservés.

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

## 12. Scrap Cooking (direction en vigueur)

Carnet de recettes en scrapbooking : papier crème vieilli, kraft, ticket de caisse ancien, masking tape vichy, tampons encrés, traits d'encre, taches d'aquarelle. Chaleureux, gourmand, artisanal, jamais surchargé. Le rose accompagne, le chocolat donne le contraste, le crème et le kraft forment la base.

### Palette

| Nom | Token CSS | Hex | Usage |
|---|---|---|---|
| Crème | `--sl-creme` | #FFF9F1 | surfaces, cartes |
| Ivoire | `--sl-ivoire` | #F8EFE3 | fond de page |
| Beige | `--sl-beige` | #E9D7C4 | fonds atténués |
| Kraft | `--sl-kraft` | #D8B596 | bordures, bannière, bandeaux |
| Rose poudré | `--sl-rose-poudre` | #E6A8B4 | bouton principal, catégorie active |
| Rose ancien | `--sl-rose-ancien` | #C97C6C | décor seulement (contraste 3,05) |
| Vanille | `--sl-vanille` | #F2D7A6 | secondaire |
| Sauge | `--sl-sauge` | #C7D8C3 | accent |
| Chocolat | `--sl-chocolat` | #654638 | texte |
| Brun café | `--sl-brun-cafe` | #8B5E3C | prix |

Tons dérivés : `--sl-chocolat-profond` #4A3229 (titres, texte sur rose), `--sl-encre-douce` #735342 (texte secondaire, 4,92 sur beige), `--sl-rose-encre` #A85A4C (rose lisible en texte, 4,74), `--sl-rose-survol` #DD97A5.

Écart assumé avec la planche : le texte blanc sur rose y fait environ 2:1. Les boutons roses portent donc un texte chocolat profond (5,97).

### Typographie

- Titres : Playfair Display (700, italique disponible).
- Interface et texte : Nunito Sans.
- Annotations : Caveat, uniquement en complément. Jamais pour un prix, un créneau, un formulaire ou une donnée de commande.
- Tickets : Courier Prime (`--font-ticket`). Le créneau de retrait reste en Nunito Sans pour la lisibilité.

### Fond de page

`public/textures/fond-aquarelle.webp` (682 × 1024, 42 Ko) : papier aquarelle pêche avec taches rose et orangé en haut à droite et en bas à gauche, fourni par la direction artistique. Posé une seule fois sur `body::before` en couche fixe (`100lvh`, `cover`), jamais répété : pas de jointure. Au-delà du format 4:3 (ordinateur), l'image est étirée à la fenêtre pour garder les deux taches visibles. La couleur de secours et `themeColor` valent #FCE0C5, sa teinte moyenne. Contraste du texte sur ce papier : chocolat 6,68, texte secondaire 5,45.

### Matières (`public/textures/`, générées par `npm run textures`)

Papier carnet (vignettes d'illustration des cartes), papier ivoire (cartes, boutons), kraft, ticket, et quatre taches d'aquarelle (rose, vanille, sauge, rond de café). Fichiers WebP de 2 à 15 Ko, produits par `scripts/textures.mts` à partir de bruit SVG.

### Classes et composants

| Élément | Où |
|---|---|
| Papier ligné, kraft, découpe irrégulière | `.sl-papier-ligne`, `.sl-papier-kraft`, `.sl-coupe-main` |
| Masking tape vichy | `Ruban` (`motif` : vichy par défaut, uni, rayé, pois) |
| Bandeau déchiré de catégorie | `Bandeau` (`src/components/brand/scrap.tsx`) |
| Ticket dentelé, séparateur pointillé | `Ticket`, `TicketSeparateur` |
| Tampon encré | `Tampon`, décoratif (`aria-hidden`) ; l'état réel reste dans un `Badge` |
| Traits d'encre | `CroissantTrait`, `CoeurTrait`, `Trombone` |
| Catégories en onglets de carnet | `data-nav-style="languettes"` |
| Carte produit sur papier | `data-card-style="carnet"` |

### Écrans de la boutique

- Vitrine : bannière kraft (ou photo) au bord déchiré, fiche de présentation épinglée au masking tape, puces pratiques, horaires sur papier ligné, onglets de catégories collants, bandeaux de catégorie, grille de cartes à deux colonnes. Le bouton d'ajout affiche son libellé à partir de 420 px et reste une icône de 44 px en dessous.
- Panier : ticket de caisse (nom de la boutique, lignes quantité × produit, prix, total, paiement au retrait), puis créneau et coordonnées sur cartes papier.
- Confirmation : tampon selon le statut réel (« Commande reçue » tant que la boutique n'a pas confirmé), ticket avec numéro, créneau, adresse, lignes, total et paiement.

### Autres écrans

- Espace commerçant : signature Sweet Link, onglets de carnet Accueil, Commandes, Catalogue, Horaires (`NavEspace`, onglet actif en rose, `aria-current`, défilement horizontal sur téléphone). L'accueil et le catalogue gardent leurs cartes papier. La file de commandes reste sobre : cartes, pastilles de statut, aucun sticker sur les lignes. Catalogue en lignes compactes (vignette 72 px, prix, statuts, flèches d'ordre de 44 px).
- Connexion, inscription, mot de passe : signature centrée, fiche papier épinglée au masking tape, croissant au trait.
- Onboarding : signature et déconnexion en en-tête, étapes inchangées.
- Erreur et page introuvable (`not-found.tsx`) : fiche papier, sticker, annotation, une seule action.

### Thèmes archivés

`THEMES` contient toujours les six thèmes précédents : les configurations enregistrées restent valides. `THEMES_VISIBLES` ne contient que `scrap_cooking`. `configAffichee()` affiche une boutique enregistrée sur un thème archivé avec Scrap Cooking, en gardant ses choix propres (logo, couverture, mode d'affichage, mise en page, descriptions, mise en avant, ordre des catégories), sans écrire en base. Pour réactiver un thème, l'ajouter à `THEMES_VISIBLES`.

### Illustrations

Les illustrations produits (`public/illustrations/`) ne sont pas modifiées par cette direction : mêmes fichiers, mêmes identifiants, mêmes associations. Seuls leur taille, leur placement et leur support (papier, ruban) changent.
