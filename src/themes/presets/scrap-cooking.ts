import type { AccentOption, ThemePreset } from "../types";

/** Accents Scrap Cooking : couleurs de capsule, texte chocolat profond (≥ 4,5:1). */
const ACCENTS_SCRAP: AccentOption[] = [
  { id: "rose_poudre", label: "Rose poudré", color: "#E6A8B4", foreground: "#4A3229" },
  { id: "vanille", label: "Vanille", color: "#F2D7A6", foreground: "#4A3229" },
  { id: "sauge", label: "Sauge", color: "#C7D8C3", foreground: "#4A3229" },
  { id: "kraft", label: "Kraft", color: "#D8B596", foreground: "#4A3229" },
];

export const scrapCooking: ThemePreset = {
  id: "scrap_cooking",
  name: "Scrap Cooking",
  description: "Le carnet de recettes : papiers anciens, masking tape vichy, étiquettes kraft et ticket de caisse.",
  colors: {
    bg: "#F8EFE3",
    bgMuted: "#E9D7C4",
    surface: "#FFF9F1",
    surfaceRaised: "#FFFCF7",
    onBg: "#654638",
    onBgMuted: "#735342",
    text: "#654638",
    textMuted: "#735342",
    heading: "#4A3229",
    price: "#8B5E3C",
    primary: "#E6A8B4",
    primaryFg: "#4A3229",
    secondary: "#F2D7A6",
    secondaryFg: "#4A3229",
    border: "#D8B596",
    focus: "#4A3229",
    badge: "#F6DDE1",
    badgeFg: "#4A3229",
    stickerBg: "#FBF1E6",
    pattern: "#E6A8B4",
    tape: "#E6A8B4",
  },
  allowedAccents: ACCENTS_SCRAP,
  typography: { display: "playfair", body: "nunito_sans", headingCase: "normal", headingWeight: 700, tracking: "normal" },
  buttons: { shape: "rounded", style: "plein" },
  cards: { style: "carnet", radius: 14, imageRatio: "1:1", shadow: "soft" },
  background: { paper: "carnet" },
  navigation: "languettes",
  decorations: ["cosmos", "gypsophile", "coeur"],
  annotations: true,
  defaultDisplayMode: "illustrations",
};
