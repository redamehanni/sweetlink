/*
 * Décorations aquarelle (public/illustrations/decorations) et objets de mise
 * en scène (public/illustrations/objets). Elles ne remplacent jamais une
 * information : elles sont toujours décoratives (alt vide, aria-hidden).
 */
export const DECORATIONS_AQUARELLE = [
  "coeur",
  "etoile",
  "fleur",
  "ruban",
  "epi_ble",
  "fraise",
  "fouet",
  "pepite",
  "feuillage",
  "gypsophile",
  "cosmos",
  "cerises",
] as const;

export type DecorationAquarelle = (typeof DECORATIONS_AQUARELLE)[number];

export const OBJETS_AQUARELLE = ["sac_kraft", "boite_patisserie", "panier_osier"] as const;

export type ObjetAquarelle = (typeof OBJETS_AQUARELLE)[number];

export function srcDecoration(id: DecorationAquarelle) {
  return `/illustrations/decorations/${id}.webp`;
}

export function srcObjet(id: ObjetAquarelle) {
  return `/illustrations/objets/${id}.webp`;
}
