"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";

/** Sélecteur de quantité en pastille : cibles de 44 px, valeur lue par les lecteurs d'écran. */
export function Quantite({
  valeur,
  min = 0,
  max,
  onChange,
  libelle,
  nomArticle,
  className,
}: {
  valeur: number;
  min?: number;
  max: number;
  onChange: (valeur: number) => void;
  libelle?: string;
  nomArticle?: string;
  className?: string;
}) {
  const bouton =
    "grid size-11 place-items-center text-heading transition-colors hover:bg-bg-muted disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus";
  return (
    <div
      role="group"
      aria-labelledby={libelle}
      aria-label={libelle ? undefined : `Quantité${nomArticle ? ` de ${nomArticle}` : ""}`}
      className={cn("inline-flex items-center overflow-hidden rounded-button border border-border bg-surface-raised", className)}
    >
      <button
        type="button"
        className={bouton}
        aria-label={`Retirer un${nomArticle ? ` ${nomArticle}` : ""}`}
        disabled={valeur <= min}
        onClick={() => onChange(Math.max(min, valeur - 1))}
      >
        <Minus aria-hidden className="size-4" strokeWidth={1.75} />
      </button>
      <output aria-live="polite" className="min-w-7 text-center text-base font-medium text-heading tabular-nums">
        {valeur}
      </output>
      <button
        type="button"
        className={bouton}
        aria-label={`Ajouter un${nomArticle ? ` ${nomArticle}` : ""}`}
        disabled={valeur >= max}
        onClick={() => onChange(Math.min(max, valeur + 1))}
      >
        <Plus aria-hidden className="size-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}
