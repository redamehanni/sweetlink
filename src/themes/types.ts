export const THEME_IDS = [
  "maison",
  "scrap_cooking",
  "sweet_pink",
  "vanilla_cream",
  "choco_club",
  "strawberry_milk",
  "bakery_club",
  "pastry_studio",
] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const FONT_IDS = [
  "cormorant",
  "nunito_sans",
  "fraunces",
  "dm_sans",
  "playfair",
  "young_serif",
  "bricolage",
  "instrument_serif",
  "instrument_sans",
  "work_sans",
] as const;
export type FontId = (typeof FONT_IDS)[number];

export const BUTTON_SHAPES = ["pill", "rounded", "square"] as const;
export type ButtonShape = (typeof BUTTON_SHAPES)[number];

/** plein : aplat doux ; contour : trait encre ; tampon : bordure épaisse et ombre décalée. */
export const BUTTON_STYLES = ["plein", "contour", "tampon"] as const;
export type ButtonStyle = (typeof BUTTON_STYLES)[number];

/**
 * papier : carte crème ; polaroid : cadre photo incliné ; ticket : étiquette dentelée ; contour : trait fin ;
 * epure : sans cadre ; carnet : papier ivoire coupé à la main (Scrap Cooking) ; filet : bord d'un pixel, sans ombre (Maison).
 */
export const CARD_STYLES = ["papier", "polaroid", "ticket", "contour", "epure", "carnet", "filet"] as const;
export type CardStyle = (typeof CARD_STYLES)[number];

/** Papier du fond de la boutique. carnet : papier vieilli et taches d'aquarelle (Scrap Cooking). */
export const PAPERS = ["lisse", "grain", "grille", "kraft", "vichy", "points", "carnet"] as const;
export type Paper = (typeof PAPERS)[number];

/** languettes : onglets de carnet illustrés (Scrap Cooking) ; filet : texte souligné d'un trait fin (Maison). */
export const NAVIGATION_STYLES = ["stickers", "etiquettes", "onglets", "texte", "languettes", "filet"] as const;
export type NavigationStyle = (typeof NAVIGATION_STYLES)[number];

export const DISPLAY_MODES = ["illustrations", "photos", "hybrid"] as const;
export type DisplayMode = (typeof DISPLAY_MODES)[number];

export const DECORATION_IDS = [
  "sprinkle",
  "etoile",
  "coeur",
  "epi_ble",
  "fraise",
  "fouet",
  "ruban",
  "fleur",
  "pepite",
  "ornement",
  "feuillage",
  "gypsophile",
  "cosmos",
  "cerises",
] as const;
export type DecorationId = (typeof DECORATION_IDS)[number];

export type SemanticColors = {
  bg: string;
  bgMuted: string;
  surface: string;
  surfaceRaised: string;
  onBg: string;
  onBgMuted: string;
  text: string;
  textMuted: string;
  heading: string;
  price: string;
  primary: string;
  primaryFg: string;
  secondary: string;
  secondaryFg: string;
  border: string;
  focus: string;
  badge: string;
  badgeFg: string;
  stickerBg: string;
  pattern: string;
  /** Ruban adhésif décoratif, posé à 75 % d'opacité. */
  tape: string;
};

export type AccentOption = {
  id: string;
  label: string;
  color: string;
  foreground: string;
};

export type ThemePreset = {
  id: ThemeId;
  name: string;
  description: string;
  colors: SemanticColors;
  allowedAccents: AccentOption[];
  typography: {
    display: FontId;
    body: FontId;
    headingCase: "normal" | "uppercase";
    headingWeight: 400 | 500 | 600 | 700 | 800;
    tracking: "normal" | "wide";
  };
  buttons: { shape: ButtonShape; style: ButtonStyle };
  cards: { style: CardStyle; radius: number; imageRatio: "1:1" | "4:5"; shadow: "none" | "soft" | "flat" };
  background: { paper: Paper };
  navigation: NavigationStyle;
  decorations: DecorationId[];
  /** Petites notes manuscrites (Caveat) dans la vitrine. */
  annotations: boolean;
  defaultDisplayMode: DisplayMode;
};
