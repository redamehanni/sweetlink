import { Badge, type TonBadge } from "@/components/ui/badge";
import { libelleFenetre } from "@/features/campagnes/affichage";
import { etatCampagne, INTENTIONS, LIBELLES_ETAT, type EtatCampagne } from "@/features/campagnes/intentions";
import type { CampagneLue } from "@/features/campagnes/lecture";
import { formaterPrix } from "@/features/catalogue/prix";

const TONS: Record<EtatCampagne, TonBadge> = {
  brouillon: "neutre",
  programmee: "information",
  en_cours: "succes",
  terminee: "indisponible",
  cloturee: "indisponible",
  archivee: "indisponible",
};

export function BadgeEtat({ campagne }: { campagne: CampagneLue }) {
  const etat = etatCampagne(campagne);
  return <Badge ton={TONS[etat]}>{LIBELLES_ETAT[etat]}</Badge>;
}

function Chiffre({ libelle, valeur, detail }: { libelle: string; valeur: string; detail?: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-input bg-surface px-3 py-2.5">
      <dt className="text-xs font-medium text-text-muted">{libelle}</dt>
      <dd className="text-xl leading-tight font-semibold text-heading tabular-nums">{valeur}</dd>
      {detail ? <dd className="text-xs text-text-muted">{detail}</dd> : null}
    </div>
  );
}

/** Carte de suivi (VISION §3) : uniquement des faits mesurés, « via l’offre ». */
export function CarteSuivi({ campagne, fuseau }: { campagne: CampagneLue; fuseau: string }) {
  const { bilan } = campagne;
  const offertes = campagne.campaign_items.every((article) => article.quantity_limit !== null)
    ? campagne.campaign_items.reduce((total, article) => total + (article.quantity_limit ?? 0), 0)
    : null;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-text-muted">
        {INTENTIONS[campagne.intent].libelle} · {libelleFenetre(campagne, fuseau)}
      </p>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Chiffre
          libelle="Pièces via l’offre"
          valeur={offertes === null ? String(bilan.pieces) : `${bilan.pieces} / ${offertes}`}
          detail={offertes === null ? "sans limite de pièces" : "vendues / mises en offre"}
        />
        <Chiffre
          libelle="Commandes via l’offre"
          valeur={campagne.orders_limit === null ? String(bilan.commandes) : `${bilan.commandes} / ${campagne.orders_limit}`}
        />
        <Chiffre libelle="Commandé via l’offre" valeur={formaterPrix(bilan.montant_commande_cents)} />
        <Chiffre libelle="Retiré via l’offre" valeur={formaterPrix(bilan.montant_retire_cents)} />
        <Chiffre libelle="Remise accordée" valeur={formaterPrix(bilan.remise_cents)} />
        <Chiffre
          libelle="Annulations"
          valeur={String(bilan.annulations)}
          detail={bilan.absences > 0 ? `dont ${bilan.absences} client${bilan.absences > 1 ? "s" : ""} absent${bilan.absences > 1 ? "s" : ""}` : undefined}
        />
      </dl>
    </div>
  );
}
