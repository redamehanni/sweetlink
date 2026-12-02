import type { Database } from "@/lib/supabase/database.types";

export type StatutCommande = Database["public"]["Enums"]["order_status"];
export type ModePaiement = Database["public"]["Enums"]["payment_mode"];
export type EtatPaiement = Database["public"]["Enums"]["payment_state"];

export const LIBELLES_STATUT: Record<StatutCommande, string> = {
  pending_payment: "En attente de paiement",
  new: "Nouvelle",
  confirmed: "Confirmée",
  preparing: "En préparation",
  ready: "Prête",
  picked_up: "Récupérée",
  cancelled: "Annulée",
  refunded: "Remboursée",
};

export const LIBELLES_PAIEMENT: Record<ModePaiement, string> = {
  at_pickup: "Au retrait, en boutique",
  online: "En ligne",
};

export const LIBELLES_ETAT_PAIEMENT: Record<EtatPaiement, string> = {
  unpaid: "Pas encore payé",
  pending: "Paiement en cours",
  paid: "Payé",
  failed: "Paiement échoué",
  refunded: "Remboursé",
  partially_refunded: "Partiellement remboursé",
};

/** File de travail du comptoir. Les commandes passées sont dans l'historique. */
export const STATUTS_ACTIFS: StatutCommande[] = ["pending_payment", "new", "confirmed", "preparing", "ready"];

export const STATUTS_HISTORIQUE: StatutCommande[] = ["picked_up", "cancelled", "refunded"];

export const FILTRES_ACTIFS: { id: string; libelle: string; statuts: StatutCommande[] }[] = [
  { id: "toutes", libelle: "Toutes", statuts: STATUTS_ACTIFS },
  { id: "new", libelle: "Nouvelles", statuts: ["new"] },
  { id: "confirmed", libelle: "Confirmées", statuts: ["confirmed"] },
  { id: "preparing", libelle: "En préparation", statuts: ["preparing"] },
  { id: "ready", libelle: "Prêtes", statuts: ["ready"] },
  { id: "cancelled", libelle: "Annulées", statuts: ["cancelled"] },
];

export const FILTRES_HISTORIQUE: { id: string; libelle: string; statuts: StatutCommande[] }[] = [
  { id: "toutes", libelle: "Toutes", statuts: STATUTS_HISTORIQUE },
  { id: "picked_up", libelle: "Récupérées", statuts: ["picked_up"] },
  { id: "cancelled", libelle: "Annulées", statuts: ["cancelled"] },
  { id: "refunded", libelle: "Remboursées", statuts: ["refunded"] },
];

export const PERIODES = [
  { id: "jour", libelle: "Aujourd’hui" },
  { id: "7", libelle: "7 jours" },
  { id: "30", libelle: "30 jours" },
  { id: "tout", libelle: "Tout" },
] as const;

type ActionStatut = { vers: StatutCommande; libelle: string; variante: "primaire" | "secondaire" | "danger" };

/** Matrice commerçant de private.transition_order_status. Le remboursement n'en fait pas partie. */
const ACTIONS: Partial<Record<StatutCommande, ActionStatut[]>> = {
  new: [
    { vers: "confirmed", libelle: "Accepter", variante: "primaire" },
    { vers: "cancelled", libelle: "Refuser", variante: "danger" },
  ],
  confirmed: [
    { vers: "preparing", libelle: "Passer en préparation", variante: "primaire" },
    { vers: "cancelled", libelle: "Annuler", variante: "danger" },
  ],
  preparing: [
    { vers: "ready", libelle: "Marquer prête", variante: "primaire" },
    { vers: "cancelled", libelle: "Annuler", variante: "danger" },
  ],
  ready: [
    { vers: "picked_up", libelle: "Marquer récupérée", variante: "primaire" },
    { vers: "cancelled", libelle: "Annuler", variante: "danger" },
  ],
};

export type MotifAnnulation = Database["public"]["Enums"]["cancel_reason"];

export const LIBELLES_MOTIF: Record<MotifAnnulation, string> = {
  merchant: "Annulée par la boutique",
  no_show: "Client absent",
  customer: "Annulée par le client",
  payment_expired: "Paiement non abouti",
  other: "Annulée",
};

const DELAI_ABSENCE_MS = 48 * 60 * 60 * 1000;

/** Même fenêtre que public.marquer_absent : du début du créneau à 48 h après sa fin. */
export function absenceDeclarable(
  statut: StatutCommande,
  debut: string | null,
  fin: string | null,
  maintenant = Date.now(),
): boolean {
  if (!debut || !fin) return false;
  if (statut !== "confirmed" && statut !== "preparing" && statut !== "ready") return false;
  return maintenant >= new Date(debut).getTime() && maintenant <= new Date(fin).getTime() + DELAI_ABSENCE_MS;
}

export function actionsAutorisees(statut: StatutCommande): ActionStatut[] {
  return ACTIONS[statut] ?? [];
}

export function transitionAutorisee(depuis: StatutCommande, vers: StatutCommande): boolean {
  return actionsAutorisees(depuis).some((action) => action.vers === vers);
}

export function filtreActif(id: string | undefined) {
  return FILTRES_ACTIFS.find((filtre) => filtre.id === id) ?? FILTRES_ACTIFS[0];
}

export function filtreHistorique(id: string | undefined) {
  return FILTRES_HISTORIQUE.find((filtre) => filtre.id === id) ?? FILTRES_HISTORIQUE[0];
}

export function periodeHistorique(id: string | undefined) {
  return PERIODES.find((periode) => periode.id === id) ?? PERIODES[2];
}

const TONS: Record<StatutCommande, "information" | "succes" | "avertissement" | "erreur" | "neutre" | "indisponible"> = {
  pending_payment: "avertissement",
  new: "information",
  confirmed: "information",
  preparing: "avertissement",
  ready: "succes",
  picked_up: "neutre",
  cancelled: "erreur",
  refunded: "neutre",
};

export function tonStatut(statut: StatutCommande) {
  return TONS[statut];
}

export type OptionLigne = {
  option?: string;
  texte?: string;
  valeurs?: { libelle?: string }[];
};

export function libellesOptions(options: unknown): string[] {
  if (!Array.isArray(options)) return [];
  return options.flatMap((option) => {
    if (!option || typeof option !== "object") return [];
    const ligne = option as OptionLigne;
    if (typeof ligne.texte === "string" && ligne.texte) return [`${ligne.option ?? "Option"} : ${ligne.texte}`];
    if (Array.isArray(ligne.valeurs) && ligne.valeurs.length > 0) {
      return [`${ligne.option ?? "Option"} : ${ligne.valeurs.map((valeur) => valeur.libelle).filter(Boolean).join(", ")}`];
    }
    return [];
  });
}

/** Recherche limitée aux caractères utiles, pour ne pas casser le filtre PostgREST. */
export function rechercheSure(valeur: string | undefined): string {
  return (valeur ?? "").replace(/[%_,.*()]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}
