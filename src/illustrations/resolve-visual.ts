import type { DisplayMode } from "@/themes/types";
import { CATEGORIES_ILLUSTRATION, ILLUSTRATIONS, trouverIllustration, type Illustration } from "./registry";

export type ImageMode = "auto" | "illustration" | "photo";

export type ProduitVisuel = {
  illustrationId?: string | null;
  imageMode?: ImageMode;
  photoUrl?: string | null;
  categorieIllustrationId?: string | null;
};

export type Visuel = { type: "photo"; src: string } | { type: "illustration"; illustration: Illustration };

const DERNIER_RECOURS = ILLUSTRATIONS[CATEGORIES_ILLUSTRATION.viennoiseries.parDefaut];

function sticker(produit: ProduitVisuel): Visuel {
  const illustration =
    trouverIllustration(produit.illustrationId) ?? trouverIllustration(produit.categorieIllustrationId) ?? DERNIER_RECOURS;
  return { type: "illustration", illustration };
}

export function resolveProductVisual(produit: ProduitVisuel, mode: DisplayMode): Visuel {
  const photo = produit.photoUrl ? ({ type: "photo", src: produit.photoUrl } as const) : null;

  if (mode === "illustrations") return sticker(produit);
  if (mode === "photos") return photo ?? sticker(produit);

  if (produit.imageMode === "illustration") return sticker(produit);
  return photo ?? sticker(produit);
}
