import Link from "next/link";
import { formaterPrix } from "@/features/catalogue/prix";
import { libelleRetrait } from "@/features/commande/creneaux";
import type { CommandeResume } from "@/features/commandes/lecture";
import { LIBELLES_STATUT, tonStatut } from "@/features/commandes/statuts";
import { Badge } from "@/components/ui/badge";
import { formaterDateHeure } from "@/lib/dates";

export function CarteCommande({ commande, fuseau }: { commande: CommandeResume; fuseau: string }) {
  const retrait = commande.pickup_starts_at && commande.pickup_ends_at
    ? libelleRetrait(commande.pickup_starts_at, commande.pickup_ends_at, fuseau)
    : "Retrait non précisé";
  return (
    <Link
      href={`/app/commandes/${commande.id}`}
      className="sl-carte flex flex-col gap-2 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="font-display text-xl leading-tight font-medium text-heading">{commande.order_number}</span>
        <Badge ton={tonStatut(commande.status)}>{LIBELLES_STATUT[commande.status]}</Badge>
      </span>
      <span className="font-medium text-heading">
        {commande.customer_first_name} {commande.customer_last_name}
      </span>
      <span className="text-sm text-text-muted">{retrait}</span>
      <span className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-text-muted">
          {commande.articles} article{commande.articles > 1 ? "s" : ""} · commandé {formaterDateHeure(commande.created_at, fuseau)}
        </span>
        <span className="font-semibold text-price tabular-nums">{formaterPrix(commande.total_cents)}</span>
      </span>
      {commande.bientot ? <span className="text-sm font-medium text-accent">Retrait dans moins de deux heures</span> : null}
    </Link>
  );
}
