"use client";

import { ChevronRight, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import type { ProduitVitrine } from "@/features/boutique/types";
import { formaterPrix } from "@/features/catalogue/prix";
import { calculerPanier, type ArticleEnOffre } from "@/features/commande/panier";
import { useOffre } from "@/features/commande/use-offre";
import { usePanier } from "@/features/commande/use-panier";

export function BarrePanier({
  businessId,
  slug,
  produits,
  offre,
}: {
  businessId: string;
  slug: string;
  produits: ProduitVitrine[];
  /** Articles de l’offre affichée, pour un total au prix de l’offre. */
  offre?: Map<string, ArticleEnOffre>;
}) {
  const { lignes } = usePanier(businessId);
  const { articles } = useOffre(businessId);
  const index = useMemo(
    () => new Map(produits.map((produit) => [produit.id, produit])),
    [produits],
  );
  const panier = calculerPanier(index, lignes, offre ?? articles);

  if (panier.nombre === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <Link
        href={`/${slug}/panier`}
        className="sl-apparition pointer-events-auto mx-auto flex min-h-14 w-full max-w-md items-center gap-3 rounded-button bg-primary px-4 text-primary-fg shadow-pop transition-colors hover:bg-primary-hover"
      >
        <ShoppingBag aria-hidden className="size-[1.1rem] shrink-0" strokeWidth={1.75} />
        <span className="flex-1 text-[0.95rem]" aria-live="polite">
          Voir mon panier
          <span className="opacity-70">
            {" · "}
            {panier.nombre} article{panier.nombre > 1 ? "s" : ""}
          </span>
        </span>
        <span className="text-[0.95rem] font-medium tabular-nums">
          {formaterPrix(panier.total)}
        </span>
        <ChevronRight aria-hidden className="size-4" strokeWidth={1.75} />
      </Link>
    </div>
  );
}
