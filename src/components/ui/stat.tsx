import Link from "next/link";
import type { ReactNode } from "react";
import { Sticker, type SourceSticker } from "@/components/brand/sticker";
import { cn } from "@/lib/cn";

const tons = {
  rose: "bg-[color-mix(in_srgb,var(--sl-strawberry-milk)_70%,var(--surface))]",
  beurre: "bg-[color-mix(in_srgb,var(--sl-butter-cream)_55%,var(--surface))]",
  sauge: "bg-[color-mix(in_srgb,var(--sl-sage-milk)_70%,var(--surface))]",
  creme: "bg-surface",
} as const;

/** Chiffre clé du tableau de bord, lisible d'un coup d'œil. */
export function StatCard({
  libelle,
  valeur,
  detail,
  sticker,
  ton = "creme",
  href,
  accent = false,
}: {
  libelle: string;
  valeur: ReactNode;
  detail?: ReactNode;
  sticker?: SourceSticker;
  ton?: keyof typeof tons;
  href?: string;
  accent?: boolean;
}) {
  const contenu = (
    <>
      {sticker ? (
        <span className="absolute -top-3 right-2">
          <Sticker {...sticker} taille={52} inclinaison={8} />
        </span>
      ) : null}
      <span className="text-sm font-bold text-text-muted">{libelle}</span>
      <span className="font-sans text-[2.1rem] leading-none font-extrabold tracking-tight text-heading tabular-nums">{valeur}</span>
      {detail ? <span className="text-sm text-text-muted">{detail}</span> : null}
    </>
  );
  const classes = cn(
    "sl-carte relative flex min-h-32 flex-col justify-end gap-1.5 p-4 pt-6",
    tons[ton],
    accent && "ring-2 ring-primary",
    href && "transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-pop",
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
