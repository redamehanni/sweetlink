import type { AccentOption, ThemePreset } from "../types";

/** Accents Maison : encres profondes, texte ivoire (≥ 4,5:1). */
const ACCENTS_MAISON: AccentOption[] = [
  { id: "encre", label: "Encre chocolat", color: "#2A1C16", foreground: "#F6F1EA" },
  { id: "bordeaux", label: "Bordeaux", color: "#6E2433", foreground: "#F6F1EA" },
  { id: "olive", label: "Olive", color: "#4C5338", foreground: "#F6F1EA" },
  { id: "noisette", label: "Noisette", color: "#7A4A2C", foreground: "#F6F1EA" },
];

export const maison: ThemePreset = {
  id: "maison",
  name: "Maison",
  description: "Éditorial et sobre : ivoire uni, encre chocolat, filets fins, grandes photos.",
  colors: {
    bg: "#F6F1EA",
    bgMuted: "#EDE6DC",
    surface: "#FFFDF9",
    surfaceRaised: "#FFFFFF",
    onBg: "#2A1C16",
    onBgMuted: "#6B5A4F",
    text: "#2A1C16",
    textMuted: "#6B5A4F",
    heading: "#2A1C16",
    price: "#2A1C16",
    primary: "#2A1C16",
    primaryFg: "#F6F1EA",
    secondary: "#EDE6DC",
    secondaryFg: "#2A1C16",
    border: "#DDD2C4",
    focus: "#2A1C16",
    badge: "#EFE8DE",
    badgeFg: "#2A1C16",
    stickerBg: "#F1EBE3",
    pattern: "#DDD2C4",
    tape: "#DDD2C4",
  },
  allowedAccents: ACCENTS_MAISON,
  typography: { display: "instrument_serif", body: "instrument_sans", headingCase: "normal", headingWeight: 400, tracking: "normal" },
  buttons: { shape: "square", style: "plein" },
  cards: { style: "filet", radius: 6, imageRatio: "1:1", shadow: "none" },
  background: { paper: "lisse" },
  navigation: "filet",
  decorations: [],
  annotations: false,
  defaultDisplayMode: "hybrid",
};
