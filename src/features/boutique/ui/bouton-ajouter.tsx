"use client";

import { Check, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ajouterLigne } from "@/features/commande/panier";
import { usePanier } from "@/features/commande/use-panier";
import { cn } from "@/lib/cn";

/** Libellé visible dès 420 px ; en dessous, le bouton reste une cible carrée de 44 px. */
export const CLASSES_BOUTON_CARTE =
  "w-11 gap-1 px-0 min-[420px]:w-auto min-[420px]:px-3";

export function BoutonAjouter({
  businessId,
  produitId,
  nom,
}: {
  businessId: string;
  produitId: string;
  nom: string;
}) {
  const { modifier } = usePanier(businessId);
  const [ajoute, setAjoute] = useState(false);

  useEffect(() => {
    if (!ajoute) return;
    const minuterie = window.setTimeout(() => setAjoute(false), 1600);
    return () => window.clearTimeout(minuterie);
  }, [ajoute]);

  return (
    <>
      <Button
        taille="sm"
        aria-label={`Ajouter ${nom} au panier`}
        className={cn(
          CLASSES_BOUTON_CARTE,
          ajoute &&
            "sl-pop bg-[var(--success-soft)] text-[var(--success-fg)] hover:bg-[var(--success-soft)]",
        )}
        onClick={() => {
          modifier((lignes) => ajouterLigne(lignes, produitId, [], 1));
          setAjoute(true);
        }}
      >
        {ajoute ? (
          <Check aria-hidden className="size-[1.1rem]" strokeWidth={3} />
        ) : (
          <Plus aria-hidden className="size-[1.1rem]" strokeWidth={2.6} />
        )}
        <span aria-hidden className="hidden min-[420px]:inline">
          {ajoute ? "Ajouté" : "Ajouter"}
        </span>
      </Button>
      <span className="sr-only" aria-live="polite">
        {ajoute ? `${nom} ajouté au panier` : ""}
      </span>
    </>
  );
}
