import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Chiffre clé du tableau de bord, lisible d'un coup d'œil. */
export function StatCard({
  libelle,
  valeur,
  detail,
  href,
  accent = false,
}: {
  libelle: string;
  valeur: ReactNode;
  detail?: ReactNode;
  href?: string;
  accent?: boolean;
}) {
  const contenu = (
    <>
      <span className="sl-surtitre">{libelle}</span>
      <span className="font-display text-[2.6rem] leading-none text-heading tabular-nums">{valeur}</span>
      {detail ? <span className="text-sm text-text-muted">{detail}</span> : null}
    </>
  );
  const classes = cn(
    "sl-carte relative flex min-h-32 flex-col justify-between gap-3 p-4",
    accent && "border-heading",
    href && "transition-colors duration-200 hover:border-heading",
  );
  if (href) {
    return (
      <Link href={href} className={classes}>
        {contenu}
      </Link>
    );
  }
  return <div className={classes}>{contenu}</div>;
}
