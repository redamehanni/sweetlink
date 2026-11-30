import { Sticker } from "@/components/brand/sticker";
import {
  DECORATIONS_AQUARELLE,
  type DecorationAquarelle,
} from "@/illustrations/decorations";
import { cn } from "@/lib/cn";
import type { DecorationId } from "@/themes/types";

const LIBELLES: Record<DecorationId, string> = {
  sprinkle: "Vermicelles",
  etoile: "Étoile",
  coeur: "Cœur",
  epi_ble: "Épi de blé",
  fraise: "Fraise",
  fouet: "Fouet",
  ruban: "Ruban",
  fleur: "Bouquet",
  pepite: "Pépites",
  ornement: "Ornement",
  feuillage: "Feuillage",
  gypsophile: "Gypsophile",
  cosmos: "Fleur de cosmos",
  cerises: "Cerises",
};

export function libelleDecoration(id: DecorationId) {
  return LIBELLES[id];
}

function estAquarelle(id: DecorationId): id is DecorationAquarelle {
  return (DECORATIONS_AQUARELLE as readonly string[]).includes(id);
}

/** Vermicelles et ornement restent des traits d'encre : ce sont des motifs, pas des objets. */
function Trait({
  id,
  taille,
  className,
}: {
  id: "sprinkle" | "ornement";
  taille: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={taille}
      height={taille}
      aria-hidden="true"
      focusable="false"
      className={cn("pointer-events-none shrink-0", className)}
    >
      {id === "sprinkle" ? (
        <g strokeLinecap="round" strokeWidth="5">
          <path d="M12 20l12-7" stroke="var(--sl-powder-pink)" />
          <path d="M38 12l5 12" stroke="var(--sl-butter-cream)" />
          <path d="M46 40l-11 5" stroke="var(--sl-sage-milk)" />
          <path d="M16 46l8 8" stroke="var(--sl-brun-cafe)" />
        </g>
      ) : (
        <path
          d="M4 32h14c4 0 6-6 10-6s4 6 4 6 0-6 4-6 6 6 10 6h14M32 32c-4 8-12 8-12 2M32 32c4 8 12 8 12 2"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function Decoration({
  id,
  className,
  taille = 40,
  inclinaison = 0,
}: {
  id: DecorationId;
  className?: string;
  taille?: number;
  inclinaison?: number;
}) {
  if (estAquarelle(id))
    return (
      <Sticker
        decoration={id}
        taille={taille}
        inclinaison={inclinaison}
        className={className}
      />
    );
  return (
    <Trait
      id={id as "sprinkle" | "ornement"}
      taille={taille}
      className={className}
    />
  );
}
