import type { AccentOption } from "./types";

/** Accents clairs : texte chocolat. */
export const ACCENTS_PASTEL: AccentOption[] = [
  { id: "bonbon", label: "Rose poudré", color: "#EFC5C7", foreground: "#654638" },
  { id: "framboise", label: "Lait fraise", color: "#EDB4B9", foreground: "#5A3B2F" },
  { id: "beurre", label: "Crème au beurre", color: "#F2E2A9", foreground: "#654638" },
  { id: "pistache", label: "Lait de sauge", color: "#D8DFCF", foreground: "#4F3A30" },
  { id: "caramel", label: "Biscuit", color: "#E3C9AE", foreground: "#4F3A30" },
];

/** Accents profonds : texte papier vanille. */
export const ACCENTS_PROFONDS: AccentOption[] = [
  { id: "cacao", label: "Chocolat", color: "#654638", foreground: "#FFF9F1" },
  { id: "noisette", label: "Caramel brûlé", color: "#8A5A38", foreground: "#FFF9F1" },
  { id: "sauge", label: "Sauge", color: "#55684B", foreground: "#FFF9F1" },
  { id: "griotte", label: "Griotte", color: "#8E4652", foreground: "#FFF9F1" },
  { id: "encre", label: "Encre cacao", color: "#4A3229", foreground: "#FFF9F1" },
];

export function accentsParId(liste: AccentOption[], ids: string[]) {
  return ids.map((id) => {
    const accent = liste.find((option) => option.id === id);
    if (!accent) throw new Error(`Accent inconnu : ${id}`);
    return accent;
  });
}
