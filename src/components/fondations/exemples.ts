import type { IllustrationId } from "@/illustrations/registry";

export const CATEGORIES_EXEMPLE = [
  { id: "viennoiseries", label: "Viennoiseries" },
  { id: "pains", label: "Pains" },
  { id: "patisseries", label: "Pâtisseries" },
  { id: "boissons", label: "Boissons" },
];

export const PRODUITS_EXEMPLE: {
  id: string;
  nom: string;
  description: string;
  prixCentimes: number;
  illustrationId: IllustrationId;
}[] = [
  { id: "p1", nom: "Croissant", description: "Pur beurre, feuilleté le matin même.", prixCentimes: 120, illustrationId: "croissant_classic" },
  { id: "p2", nom: "Pain au chocolat", description: "Deux barres de chocolat noir.", prixCentimes: 140, illustrationId: "pain_chocolat" },
  { id: "p3", nom: "Baguette tradition", description: "Levain naturel, croûte dorée.", prixCentimes: 130, illustrationId: "baguette_tradition" },
  { id: "p4", nom: "Éclair au chocolat", description: "Crème pâtissière au chocolat.", prixCentimes: 320, illustrationId: "eclair_chocolat" },
  { id: "p5", nom: "Tarte aux fraises", description: "Part individuelle, fraises de saison.", prixCentimes: 450, illustrationId: "tarte_fraises" },
  { id: "p6", nom: "Café", description: "Expresso, à emporter.", prixCentimes: 180, illustrationId: "cafe" },
];
