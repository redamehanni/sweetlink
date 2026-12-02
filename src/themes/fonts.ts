import type { FontId } from "./types";

export const FONTS: Record<FontId, { label: string; variable: string; fallback: string }> = {
  cormorant: { label: "Cormorant Garamond", variable: "--font-cormorant", fallback: "Georgia, serif" },
  nunito_sans: { label: "Nunito Sans", variable: "--font-nunito", fallback: "'Segoe UI', sans-serif" },
  fraunces: { label: "Fraunces", variable: "--font-fraunces", fallback: "Georgia, serif" },
  dm_sans: { label: "DM Sans", variable: "--font-dm", fallback: "'Segoe UI', sans-serif" },
  playfair: { label: "Playfair Display", variable: "--font-playfair", fallback: "Georgia, serif" },
  young_serif: { label: "Young Serif", variable: "--font-young", fallback: "Georgia, serif" },
  bricolage: { label: "Bricolage Grotesque", variable: "--font-bricolage", fallback: "'Segoe UI', sans-serif" },
  instrument_serif: { label: "Instrument Serif", variable: "--font-instrument", fallback: "Georgia, serif" },
  instrument_sans: { label: "Instrument Sans", variable: "--font-instrument-sans", fallback: "'Helvetica Neue', Arial, sans-serif" },
  work_sans: { label: "Work Sans", variable: "--font-work", fallback: "'Segoe UI', sans-serif" },
};

export const FONT_PAIRS = [
  { id: "maison", label: "Maison", display: "instrument_serif", body: "instrument_sans" },
  { id: "carnet", label: "Carnet", display: "cormorant", body: "nunito_sans" },
  { id: "gourmande", label: "Gourmande", display: "fraunces", body: "nunito_sans" },
  { id: "classique", label: "Classique", display: "playfair", body: "nunito_sans" },
  { id: "retro", label: "Rétro", display: "young_serif", body: "work_sans" },
  { id: "genereuse", label: "Généreuse", display: "bricolage", body: "dm_sans" },
  { id: "raffinee", label: "Raffinée", display: "instrument_serif", body: "work_sans" },
] as const satisfies readonly { id: string; label: string; display: FontId; body: FontId }[];

export type FontPairId = (typeof FONT_PAIRS)[number]["id"];

export function pileDePolices(id: FontId) {
  const police = FONTS[id];
  return `var(${police.variable}), ${police.fallback}`;
}
