import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ProductVisual } from "@/components/brand/product-visual";
import { Ruban } from "@/components/ui/ruban";
import type { ProduitVisuel } from "@/illustrations/resolve-visual";
import type { DisplayMode } from "@/themes/types";

export function formaterPrix(centimes: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(centimes / 100);
}

export function ProductCard({
  nom,
  description,
  prixCentimes,
  visuel,
  mode,
  afficherDescription,
  rang,
  action,
  lien,
  coupDeCoeur = false,
  ruban = false,
  prixBarreCentimes,
  mention,
}: {
  nom: string;
  description?: string;
  prixCentimes: number;
  visuel: ProduitVisuel;
  mode: DisplayMode;
  afficherDescription: boolean;
  rang: number;
  action?: ReactNode;
  lien?: string;
  coupDeCoeur?: boolean;
  /** Masking tape sur le coin : réservé à quelques cartes, jamais à toutes. */
  ruban?: boolean;
  /** Prix habituel barré, sur une offre. */
  prixBarreCentimes?: number;
  mention?: string;
}) {
  return (
    <article
      className="sl-product-card sl-apparition has-[a[data-lien-carte]:focus-visible]:outline-2 has-[a[data-lien-carte]:focus-visible]:outline-offset-2 has-[a[data-lien-carte]:focus-visible]:outline-focus"
      style={{ "--rang": rang } as CSSProperties}
    >
      {ruban ? <Ruban position="haut-gauche" className="w-16" /> : null}
      <div className="relative">
        <ProductVisual produit={visuel} mode={mode} nom={nom} prioritaire={rang <= 2} />
        {coupDeCoeur ? <span className="sl-etiquette absolute -right-1.5 bottom-2 shadow-sm">Coup de cœur</span> : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 px-1">
        <h4 className="font-display text-[1.12rem] leading-[1.15] text-heading">
          {lien ? (
            <Link href={lien} data-lien-carte className="after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none">
              {nom}
            </Link>
          ) : (
            nom
          )}
        </h4>
        {afficherDescription && description ? <p className="line-clamp-2 text-[0.84rem] leading-snug text-text-muted">{description}</p> : null}
        {mention ? <p className="text-[0.84rem] font-bold text-heading">{mention}</p> : null}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <p className="flex flex-col leading-none tabular-nums">
            <span className="text-[1.05rem] font-extrabold text-price">{formaterPrix(prixCentimes)}</span>
            {prixBarreCentimes !== undefined && prixBarreCentimes > prixCentimes ? (
              <s className="mt-1 text-[0.8rem] text-text-muted">
                <span className="sr-only">au lieu de </span>
                {formaterPrix(prixBarreCentimes)}
              </s>
            ) : null}
          </p>
          {action ? <div className="relative z-[1]">{action}</div> : null}
        </div>
      </div>
    </article>
  );
}
