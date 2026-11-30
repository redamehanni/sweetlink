import type { ImageMode } from "@/illustrations/resolve-visual";
import type { StorefrontConfig } from "@/themes/schema";

export type ValeurVitrine = {
  id: string;
  libelle: string;
  supplement: number;
  disponible: boolean;
};

export type OptionVitrine = {
  id: string;
  nom: string;
  type: "single" | "multiple" | "text";
  obligatoire: boolean;
  min: number | null;
  max: number | null;
  longueurMax: number | null;
  valeurs: ValeurVitrine[];
};

export type ProduitVitrine = {
  id: string;
  nom: string;
  description: string;
  prix: number;
  illustrationId: string | null;
  categorieIllustrationId: string | null;
  modeImage: ImageMode;
  photoUrl: string | null;
  allergenes: string[];
  noteAllergenes: string | null;
  maxParCommande: number | null;
  enAvant: boolean;
  options: OptionVitrine[];
};

export type CategorieVitrine = {
  id: string;
  nom: string;
  illustrationId: string | null;
  produits: ProduitVitrine[];
};

export type PlageVitrine = { jour: number; debut: string; fin: string };

export type Boutique = {
  id: string;
  slug: string;
  nom: string;
  description: string;
  logoUrl: string | null;
  couvertureUrl: string | null;
  instagram: string | null;
  telephone: string | null;
  fuseau: string;
  conditions: string | null;
  paiementRetrait: boolean;
  magasin: {
    id: string;
    nom: string;
    adresse: string | null;
    codePostal: string | null;
    ville: string | null;
    plages: PlageVitrine[];
  } | null;
  categories: CategorieVitrine[];
  config: StorefrontConfig;
};
