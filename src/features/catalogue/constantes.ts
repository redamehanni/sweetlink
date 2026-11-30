export const ALLERGENES = [
  "gluten",
  "crustaces",
  "oeufs",
  "poissons",
  "arachides",
  "soja",
  "lait",
  "fruits_a_coque",
  "celeri",
  "moutarde",
  "sesame",
  "sulfites",
  "lupin",
  "mollusques",
] as const;

export type Allergene = (typeof ALLERGENES)[number];

export const LIBELLES_ALLERGENES: Record<Allergene, string> = {
  gluten: "Gluten",
  crustaces: "Crustacés",
  oeufs: "Œufs",
  poissons: "Poissons",
  arachides: "Arachides",
  soja: "Soja",
  lait: "Lait",
  fruits_a_coque: "Fruits à coque",
  celeri: "Céleri",
  moutarde: "Moutarde",
  sesame: "Sésame",
  sulfites: "Sulfites",
  lupin: "Lupin",
  mollusques: "Mollusques",
};

export const STATUTS = ["draft", "active", "inactive", "archived"] as const;
export type StatutProduit = (typeof STATUTS)[number];

export const LIBELLES_STATUT: Record<StatutProduit, string> = {
  draft: "Brouillon",
  active: "En ligne",
  inactive: "Masqué",
  archived: "Archivé",
};

export const SORTES = ["standard", "limited_edition", "special_orders"] as const;
export type SorteCategorie = (typeof SORTES)[number];

export const LIBELLES_SORTE: Record<SorteCategorie, string> = {
  standard: "Classique",
  limited_edition: "Édition limitée",
  special_orders: "Commandes spéciales",
};

export const MODES_IMAGE = ["auto", "illustration", "photo"] as const;
export type ModeImage = (typeof MODES_IMAGE)[number];

export const LIBELLES_MODE: Record<ModeImage, string> = {
  auto: "Automatique : la photo si elle existe, sinon l'illustration",
  illustration: "Toujours l'illustration",
  photo: "La photo, sinon l'illustration",
};

export const TYPES_OPTION = ["single", "multiple", "text"] as const;
export type TypeOption = (typeof TYPES_OPTION)[number];

export const LIBELLES_OPTION: Record<TypeOption, string> = {
  single: "Un seul choix",
  multiple: "Plusieurs choix",
  text: "Texte libre",
};

export function estAllergene(valeur: string): valeur is Allergene {
  return (ALLERGENES as readonly string[]).includes(valeur);
}
