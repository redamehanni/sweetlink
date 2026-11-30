import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

const POSITIONS = {
  "haut-gauche": "-top-2.5 -left-3 -rotate-[24deg]",
  "haut-droite": "-top-2.5 -right-3 rotate-[22deg]",
  "haut-centre": "-top-3 left-1/2 -translate-x-1/2 -rotate-2",
  "bas-droite": "-bottom-2.5 -right-3 -rotate-[20deg]",
} as const;

/** Masking tape décoratif : ne recouvre que le bord d'une carte, jamais son contenu. Vichy par défaut. */
export function Ruban({
  position = "haut-gauche",
  motif = "vichy",
  couleur,
  className,
}: {
  position?: keyof typeof POSITIONS;
  motif?: "vichy" | "uni" | "raye" | "pois";
  couleur?: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      data-motif={motif === "uni" ? undefined : motif}
      className={cn("sl-tape", POSITIONS[position], className)}
      style={couleur ? ({ "--tape": couleur } as CSSProperties) : undefined}
    />
  );
}
