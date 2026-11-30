import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

const ETAPES = [
  { titre: "Compte" },
  { titre: "Boulangerie" },
  { titre: "Catalogue" },
  { titre: "Horaires et retraits" },
  { titre: "Activation" },
];

export function BarreEtapes({ actuelle }: { actuelle: 1 | 2 | 3 | 4 | 5 }) {
  const courante = ETAPES[actuelle - 1];
  return (
    <nav aria-label="Étapes de configuration" className="flex flex-col gap-2">
      <p className="text-sm text-text-muted sm:hidden">
        Étape {actuelle} sur {ETAPES.length} : <span className="font-bold text-heading">{courante.titre}</span>
      </p>
      <ol className="grid grid-cols-5">
        {ETAPES.map((etape, index) => {
          const numero = index + 1;
          const enCours = numero === actuelle;
          const faite = numero < actuelle;
          return (
            <li key={etape.titre} className="relative flex flex-col items-center gap-1.5" aria-current={enCours ? "step" : undefined}>
              {index > 0 ? (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-[0.95rem] right-1/2 left-[-50%] h-0.5 -translate-y-1/2",
                    numero <= actuelle ? "bg-primary" : "sl-pointilles",
                  )}
                />
              ) : null}
              <span
                aria-hidden
                className={cn(
                  "relative grid size-[1.9rem] place-items-center rounded-full border-[1.5px] text-sm font-extrabold",
                  faite && "border-primary bg-primary text-primary-fg",
                  enCours && "border-heading bg-surface-raised text-heading shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_55%,transparent)]",
                  !faite && !enCours && "border-border bg-surface text-text-muted",
                )}
              >
                {faite ? <Check className="size-4" strokeWidth={3} /> : numero}
              </span>
              <span
                className={cn(
                  "sr-only text-center text-xs leading-tight sm:not-sr-only",
                  enCours ? "font-bold text-heading" : "text-text-muted",
                )}
              >
                {etape.titre}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
