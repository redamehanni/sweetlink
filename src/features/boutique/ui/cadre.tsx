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
  const classes = cn("shrink-0 rounded-full", className);
  if (boutique.logoUrl) {
    return (
      <Image
        src={boutique.logoUrl}
        alt=""
        width={taille}
        height={taille}
        className={cn(classes, "bg-surface object-cover ring-1 ring-border")}
        style={{ width: taille, height: taille }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(classes, "grid place-items-center bg-encre font-display text-ivoire")}
      style={{ width: taille, height: taille, fontSize: taille * 0.42 }}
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
      <div
        className={cn(
          "mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] sm:px-6",
          retour ? "pt-[max(0.5rem,env(safe-area-inset-top))]" : "sm:pt-6",
        )}
      >
        {retour ? (
          <header className="-mx-4 flex items-center justify-between gap-3 border-b border-border px-4 pb-2 sm:-mx-6 sm:px-6">
            <Link
              href={retour.href}
              className="-ml-2 inline-flex min-h-11 shrink-0 items-center gap-1 px-2 text-sm whitespace-nowrap text-on-bg hover:underline underline-offset-4"
            >
              <ChevronLeft aria-hidden className="size-4" strokeWidth={1.75} />
              {retour.libelle}
            </Link>
            <Link
              href={`/${boutique.slug}`}
              aria-label={boutique.nom}
              className="flex min-h-11 min-w-0 items-center gap-2.5"
            >
              <span className="hidden truncate font-display text-xl text-on-bg min-[440px]:block">
                {boutique.nom}
              </span>
              <LogoBoutique boutique={boutique} taille={34} />
            </Link>
          </header>
        ) : null}
        <main className="flex flex-1 flex-col gap-6">{children}</main>
        <footer className="mt-10 flex flex-col items-center gap-2 border-t border-border pt-6 text-center text-[0.8rem] text-on-bg-muted">
          <span>Commande en ligne, paiement au retrait</span>
          <span className="inline-flex items-baseline gap-1.5">
            Propulsé par
            <Marque taille="sm" className="text-[1.05rem] text-on-bg" />
          </span>
        </footer>
      </div>
    </ThemeRoot>
  );
}
