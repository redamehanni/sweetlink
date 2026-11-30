import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Marque } from "@/components/brand/marque";
import { ThemeRoot } from "@/components/storefront/theme-root";
import type { Boutique } from "@/features/boutique/types";
import { cn } from "@/lib/cn";

export function initiales(nom: string) {
  return (
    nom
      .split(/\s+/)
      .filter((mot) => mot.length > 2)
      .slice(0, 2)
      .map((mot) => mot[0]?.toUpperCase())
      .join("") || nom.slice(0, 2).toUpperCase()
  );
}

export function LogoBoutique({
  boutique,
  taille,
  className,
}: {
  boutique: Boutique;
  taille: number;
  className?: string;
}) {
  const classes = cn(
    "shrink-0 rounded-full border-[3px] border-[var(--surface-raised)] bg-[var(--surface)] shadow-[0_6px_14px_-8px_rgb(74_50_41/0.55)]",
    className,
  );
  if (boutique.logoUrl) {
    return (
      <Image
        src={boutique.logoUrl}
        alt=""
        width={taille}
        height={taille}
        className={cn(classes, "object-cover")}
        style={{ width: taille, height: taille }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        classes,
        "grid place-items-center font-display font-bold text-heading",
      )}
      style={{ width: taille, height: taille, fontSize: taille * 0.36 }}
    >
      {initiales(boutique.nom)}
    </span>
  );
}

export function CadreBoutique({
  boutique,
  children,
  retour,
}: {
  boutique: Boutique;
  children: ReactNode;
  /** Sous-pages : lien de retour et rappel de la boutique. La vitrine pose sa propre en-tête. */
  retour?: { href: string; libelle: string };
}) {
  return (
    <ThemeRoot config={boutique.config} className="min-h-dvh">
      <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[calc(7.5rem+env(safe-area-inset-bottom))]">
        {retour ? (
          <header className="flex items-center justify-between gap-3">
            <Link
              href={retour.href}
              className="-ml-2 inline-flex min-h-11 shrink-0 items-center gap-1 rounded-button px-2 text-sm font-bold whitespace-nowrap text-on-bg hover:bg-[color-mix(in_srgb,var(--on-bg)_8%,transparent)]"
            >
              <ChevronLeft aria-hidden className="size-5" />
              {retour.libelle}
            </Link>
            <Link
              href={`/${boutique.slug}`}
              aria-label={boutique.nom}
              className="flex min-h-11 min-w-0 items-center gap-2"
            >
              <span className="hidden truncate font-display text-lg font-bold text-on-bg min-[440px]:block">
                {boutique.nom}
              </span>
              <LogoBoutique boutique={boutique} taille={38} />
            </Link>
          </header>
        ) : null}
        <main className="flex flex-1 flex-col gap-6">{children}</main>
        <footer className="flex flex-col items-center gap-1.5 pt-8 text-center text-sm text-on-bg-muted">
          <span className="sl-pointilles mb-3 w-24" aria-hidden />
          <span>Commande en ligne, paiement au retrait</span>
          <span className="inline-flex items-center gap-1.5">
            propulsé par{" "}
            <Marque
              taille="sm"
              className="text-xl text-on-bg [&_span_span]:text-on-bg"
            />
          </span>
        </footer>
      </div>
    </ThemeRoot>
  );
}
