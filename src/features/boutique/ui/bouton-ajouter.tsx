"use client";

import { Check, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ajouterLigne } from "@/features/commande/panier";
import { usePanier } from "@/features/commande/use-panier";
import { cn } from "@/lib/cn";
import { CLASSES_BOUTON_CARTE } from "./classes";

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
        variante="fantome"
        aria-label={`Ajouter ${nom} au panier`}
        className={cn(
          CLASSES_BOUTON_CARTE,
          ajoute && "sl-pop border-heading bg-heading text-surface hover:bg-heading",
        )}
        onClick={() => {
          modifier((lignes) => ajouterLigne(lignes, produitId, [], 1));
          setAjoute(true);
        }}
      >
        {ajoute ? (
          <Check aria-hidden className="size-4" strokeWidth={2} />
        ) : (
          <Plus aria-hidden className="size-4" strokeWidth={1.75} />
        )}
      </Button>
      <span className="sr-only" aria-live="polite">
        {ajoute ? `${nom} ajouté au panier` : ""}
      </span>
    </>
  );
}
