import { cn } from "@/lib/cn";

const LOGOS = {
  horizontal: { fichier: "sweet-link-horizontal", largeur: 1294, hauteur: 442 },
  principal: { fichier: "sweet-link-primary", largeur: 1348, hauteur: 548 },
  macaron: { fichier: "sweet-link-seal", largeur: 1001, hauteur: 1001 },
} as const;

/** Le macaron porte son propre fond : il n'a pas de version inversée. */
const INVERSABLES = new Set<keyof typeof LOGOS>(["horizontal", "principal"]);

/**
 * Logo Sweet Link (`public/branding/logos`). La hauteur se règle par `className`
 * (`h-9` par défaut) ; `inverse` sert sur les fonds chocolat.
 */
export function Marque({
  version = "horizontal",
  inverse = false,
  alt = "Sweet Link",
  className,
}: {
  version?: keyof typeof LOGOS;
  inverse?: boolean;
  /** Vide quand le logo est décoratif, à côté d'un autre logo ou du nom en texte. */
  alt?: string;
  className?: string;
}) {
  const logo = LOGOS[version];
  const suffixe = inverse && INVERSABLES.has(version) ? "-inverse" : "";
  return (
    // eslint-disable-next-line @next/next/no-img-element -- SVG vectoriel servi tel quel, sans optimisation d'image.
    <img
      src={`/branding/logos/${logo.fichier}${suffixe}.svg`}
      alt={alt}
      width={logo.largeur}
      height={logo.hauteur}
      className={cn("h-9 w-auto shrink-0 select-none", className)}
      draggable={false}
    />
  );
}
