import { Sticker } from "@/components/brand/sticker";
import { cn } from "@/lib/cn";

/** Signature Sweet Link : nom éditorial et petit cœur aquarelle. */
export function Marque({
  taille = "md",
  className,
}: {
  taille?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dimensions = {
    sm: { texte: "text-2xl", coeur: 22 },
    md: { texte: "text-[1.9rem]", coeur: 26 },
    lg: { texte: "text-5xl", coeur: 40 },
  }[taille];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-display font-bold italic leading-none text-heading",
        dimensions.texte,
        className,
      )}
    >
      <Sticker decoration="coeur" taille={dimensions.coeur} inclinaison={-12} />
      <span>
        Sweet <span className="text-rose-encre">Link</span>
      </span>
    </span>
  );
}
