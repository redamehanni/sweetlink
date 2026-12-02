import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formaterPrix } from "@/features/catalogue/prix";
import { libelleRetrait } from "@/features/commande/creneaux";
import { changerStatut, marquerAbsent } from "@/features/commandes/actions";
import { lireCommande } from "@/features/commandes/lecture";
import {
  absenceDeclarable,
  actionsAutorisees,
  LIBELLES_MOTIF,
  LIBELLES_ETAT_PAIEMENT,
  LIBELLES_PAIEMENT,
  LIBELLES_STATUT,
  libellesOptions,
  tonStatut,
} from "@/features/commandes/statuts";
import { formaterDateHeure } from "@/lib/dates";

export const metadata = { title: "Commande · Sweet Link" };

export default function PageDetail({
  params,
  searchParams,
}: {
  params: Promise<{ commande: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Contenu params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({
  params,
  searchParams,
}: {
  params: Promise<{ commande: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { commande: id } = await params;
  const { erreur } = await searchParams;
  const commande = await lireCommande(id);
  if (!commande) notFound();
  const actions = actionsAutorisees(commande.status);
  const principales = actions.filter((action) => action.variante !== "danger");
  const annulation = actions.find((action) => action.vers === "cancelled");
  const absence = absenceDeclarable(commande.status, commande.pickup_starts_at, commande.pickup_ends_at);
  const adresse = [commande.magasin?.address_line, [commande.magasin?.postal_code, commande.magasin?.city].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="flex flex-col gap-4">
      <Link href="/app/commandes" className="min-h-11 text-sm font-medium text-heading">
        ← Commandes
      </Link>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">{commande.order_number}</h1>
          <Badge ton={tonStatut(commande.status)}>
            {commande.status === "cancelled" && commande.cancel_reason
              ? LIBELLES_MOTIF[commande.cancel_reason]
              : LIBELLES_STATUT[commande.status]}
          </Badge>
          {commande.offre ? <Badge>Via l’offre · {commande.offre.name}</Badge> : null}
        </div>
        <p className="text-text-muted">Passée {formaterDateHeure(commande.created_at, commande.fuseau)}</p>
      </header>
      {erreur === "absence" ? (
        <Alert ton="erreur">L’absence se déclare entre le début du créneau et 48 h après sa fin.</Alert>
      ) : erreur ? (
        <Alert ton="erreur">Cette action n’est plus possible pour cette commande.</Alert>
      ) : null}

      <section className="sl-carte flex flex-col gap-2 p-4">
        <h2 className="text-[length:var(--text-h2)] text-heading">Client</h2>
        <p className="font-medium">{commande.customer_first_name} {commande.customer_last_name}</p>
        <p><a className="underline underline-offset-4" href={`mailto:${commande.customer_email}`}>{commande.customer_email}</a></p>
        <p><a className="underline underline-offset-4" href={`tel:${commande.customer_phone}`}>{commande.customer_phone}</a></p>
        {commande.customer_comment ? <p className="text-text-muted">Commentaire : {commande.customer_comment}</p> : null}
      </section>

      <section className="sl-carte flex flex-col gap-3 p-4">
        <h2 className="text-[length:var(--text-h2)] text-heading">Produits</h2>
        <ul className="flex flex-col gap-3">
          {commande.lignes.map((ligne, rang) => (
            <li key={`${ligne.product_name}-${rang}`} className="flex items-start justify-between gap-3">
              <span>
                <span className="font-medium">{ligne.quantity} × {ligne.product_name}</span>
                {libellesOptions(ligne.options).map((option) => (
                  <span key={option} className="block text-sm text-text-muted">{option}</span>
                ))}
                <span className="block text-sm text-text-muted">
                  {formaterPrix(ligne.unit_price_cents)} l’unité
                  {ligne.campaign_item_id && ligne.regular_unit_price_cents > ligne.unit_price_cents ? (
                    <> · prix de l’offre, au lieu de <s>{formaterPrix(ligne.regular_unit_price_cents)}</s></>
                  ) : null}
                </span>
              </span>
              <span className="font-medium tabular-nums">{formaterPrix(ligne.line_total_cents)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between border-t border-border pt-3 text-lg font-medium">
          <span>Total</span>
          <span className="tabular-nums">{formaterPrix(commande.total_cents)}</span>
        </p>
      </section>

      <section className="sl-carte flex flex-col gap-2 p-4">
        <h2 className="text-[length:var(--text-h2)] text-heading">Retrait</h2>
        <p className="font-medium">
          {commande.pickup_starts_at && commande.pickup_ends_at
            ? libelleRetrait(commande.pickup_starts_at, commande.pickup_ends_at, commande.fuseau)
            : "Créneau non précisé"}
        </p>
        {commande.magasin ? <p>{commande.magasin.name}{adresse ? ` · ${adresse}` : ""}</p> : null}
        <p>Paiement : {LIBELLES_PAIEMENT[commande.payment_mode]}</p>
        <p>État : {LIBELLES_ETAT_PAIEMENT[commande.payment_status]}</p>
        {commande.status === "cancelled" && commande.payment_status !== "refunded" && commande.payment_status !== "partially_refunded" ? (
          <p className="text-sm text-text-muted">L’annulation ne rembourse pas un paiement déjà encaissé.</p>
        ) : null}
      </section>

      {principales.length > 0 || annulation ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-[length:var(--text-h2)] text-heading">Actions</h2>
          {principales.map((action) => (
            <form key={action.vers} action={changerStatut}>
              <input type="hidden" name="commande" value={commande.id} />
              <input type="hidden" name="vers" value={action.vers} />
              <Button type="submit" className="w-full">{action.libelle}</Button>
            </form>
          ))}
          {absence ? (
            <form action={marquerAbsent} className="flex flex-col gap-1">
              <input type="hidden" name="commande" value={commande.id} />
              <Button type="submit" variante="secondaire" className="w-full">Client absent</Button>
              <p className="text-sm text-text-muted">La commande est annulée et les pièces redeviennent disponibles.</p>
            </form>
          ) : null}
          {annulation ? (
            <form action={changerStatut} className="sl-carte flex flex-col gap-3 p-4">
              <input type="hidden" name="commande" value={commande.id} />
              <input type="hidden" name="vers" value="cancelled" />
              <label htmlFor="note" className="text-sm font-medium text-heading">Motif d’annulation (facultatif)</label>
              <textarea id="note" name="note" maxLength={240} className="min-h-20 rounded-input border border-border bg-surface-raised p-3 text-base" />
              <Button type="submit" variante="danger">{annulation.libelle}</Button>
            </form>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
