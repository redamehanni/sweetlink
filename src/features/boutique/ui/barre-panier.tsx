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
        className="sl-apparition pointer-events-auto mx-auto flex min-h-14 w-full max-w-md items-center gap-3 rounded-[14px] border border-[color-mix(in_srgb,var(--primary)_65%,var(--heading))] bg-primary bg-[image:var(--sl-tex-ivoire)] bg-[length:480px] bg-blend-multiply py-2 pr-3 pl-2 text-primary-fg shadow-[0_2px_0_color-mix(in_srgb,var(--primary)_55%,var(--heading)),0_16px_28px_-14px_rgb(74_50_41/0.6)] transition-[translate] hover:bg-primary-hover active:translate-y-px"
      >
        <span className="relative grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface-raised text-heading">
          <ShoppingBag aria-hidden className="size-5" />
          <span
            aria-hidden
            className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-heading px-1 text-[0.7rem] font-extrabold text-surface-raised tabular-nums"
          >
            {panier.nombre}
          </span>
        </span>
        <span className="flex flex-1 flex-col leading-tight" aria-live="polite">
          <span className="font-bold">Voir mon panier</span>
          <span className="text-sm">
            {panier.nombre} article{panier.nombre > 1 ? "s" : ""}
          </span>
        </span>
        <span className="text-lg font-extrabold tabular-nums">
          {formaterPrix(panier.total)}
        </span>
        <ChevronRight aria-hidden className="size-5" />
      </Link>
    </div>
  );
}
