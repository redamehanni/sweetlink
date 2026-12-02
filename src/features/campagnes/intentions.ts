import { bornesJour, instantMur, jourLocal, jourSuivant } from "@/lib/dates";

export type Intention = "unsold" | "happy_hour" | "first_buyers";

export const INTENTIONS: Record<
  Intention,
  { libelle: string; resume: string; reduction: number }
> = {
  unsold: {
    libelle: "Invendus du jour",
    resume: "Écoulez ce qui reste avant la fermeture, à retirer aujourd’hui.",
    reduction: 30,
  },
  happy_hour: {
    libelle: "Happy hour",
    resume: "Un prix doux sur une plage horaire creuse.",
    reduction: 20,
  },
  first_buyers: {
    libelle: "Premiers acheteurs",
    resume: "Un prix réservé aux premières commandes.",
    reduction: 20,
  },
};

export const ORDRE_INTENTIONS: Intention[] = ["unsold", "happy_hour", "first_buyers"];

export const REDUCTIONS = [10, 20, 30, 50] as const;

/** Une offre se prépare au plus deux semaines à l’avance. */
export const HORIZON_JOURS = 14;

export function estIntention(valeur: unknown): valeur is Intention {
  return valeur === "unsold" || valeur === "happy_hour" || valeur === "first_buyers";
}

export type SaisieFenetre = {
  /** Jour du retrait (happy hour) ou premier jour (premiers acheteurs), AAAA-MM-JJ. */
  jour: string;
  /** Dernier jour du retrait (premiers acheteurs). */
  jourFin: string;
  /** HH:MM, début du retrait (happy hour). */
  heureDebut: string;
  /** HH:MM, fin du retrait (invendus, happy hour). */
  heureFin: string;
};

export type Fenetres = {
  debut: Date;
  fin: Date;
  retraitDebut: Date;
  retraitFin: Date;
};

export type ErreurFenetre =
  | "heure_passee"
  | "heures_inversees"
  | "jour_passe"
  | "jours_inverses"
  | "trop_loin";

export const MESSAGES_FENETRE: Record<ErreurFenetre, string> = {
  heure_passee: "Cette heure est déjà passée. Choisissez une heure plus tardive.",
  heures_inversees: "L’heure de fin doit venir après l’heure de début.",
  jour_passe: "Ce jour est déjà passé.",
  jours_inverses: "Le dernier jour doit venir après le premier.",
  trop_loin: `Une offre se prépare au plus ${HORIZON_JOURS} jours à l’avance.`,
};

function ecartJours(de: string, a: string): number {
  return Math.round((Date.parse(`${a}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000);
}

/**
 * Fenêtres d’une campagne selon son intention, dans le fuseau de la boutique.
 * Les commandes s’ouvrent dès l’enregistrement et ferment à la fin du retrait.
 * Le retrait d’une happy hour est une seule plage datée (arbitrage S10).
 */
export function calculerFenetres(
  intention: Intention,
  saisie: SaisieFenetre,
  maintenant: Date,
  fuseau: string,
): { ok: true; fenetres: Fenetres } | { ok: false; erreur: ErreurFenetre } {
  const aujourdhui = jourLocal(maintenant, fuseau);
  let retraitDebut: Date;
  let retraitFin: Date;

  if (intention === "unsold") {
    retraitDebut = maintenant;
    retraitFin = instantMur(aujourdhui, saisie.heureFin, fuseau);
  } else if (intention === "happy_hour") {
    if (saisie.jour < aujourdhui) return { ok: false, erreur: "jour_passe" };
    if (ecartJours(aujourdhui, saisie.jour) > HORIZON_JOURS) return { ok: false, erreur: "trop_loin" };
    if (saisie.heureFin <= saisie.heureDebut) return { ok: false, erreur: "heures_inversees" };
    retraitDebut = instantMur(saisie.jour, saisie.heureDebut, fuseau);
    retraitFin = instantMur(saisie.jour, saisie.heureFin, fuseau);
  } else {
    if (saisie.jour < aujourdhui) return { ok: false, erreur: "jour_passe" };
    if (saisie.jourFin < saisie.jour) return { ok: false, erreur: "jours_inverses" };
    if (ecartJours(aujourdhui, saisie.jourFin) > HORIZON_JOURS) return { ok: false, erreur: "trop_loin" };
    retraitDebut = bornesJour(saisie.jour, fuseau).debut;
    retraitFin = bornesJour(saisie.jourFin, fuseau).fin;
  }

  if (retraitFin.getTime() <= maintenant.getTime()) return { ok: false, erreur: "heure_passee" };
  return {
    ok: true,
    fenetres: { debut: maintenant, fin: retraitFin, retraitDebut, retraitFin },
  };
}

/** Valeurs de départ du formulaire : aujourd’hui, ou demain pour les premiers acheteurs. */
export function saisieParDefaut(intention: Intention, maintenant: Date, fuseau: string): SaisieFenetre {
  const aujourdhui = jourLocal(maintenant, fuseau);
  const demain = jourSuivant(aujourdhui);
  if (intention === "first_buyers") {
    return { jour: demain, jourFin: demain, heureDebut: "08:00", heureFin: "19:00" };
  }
  if (intention === "happy_hour") {
    return { jour: aujourdhui, jourFin: aujourdhui, heureDebut: "16:00", heureFin: "18:00" };
  }
  return { jour: aujourdhui, jourFin: aujourdhui, heureDebut: "00:00", heureFin: "19:00" };
}

function heureLocale(date: Date, fuseau: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: fuseau, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}

/** Saisie d’un brouillon existant, pour le formulaire de modification. */
export function saisieDepuis(
  campagne: { pickup_starts_at: string; pickup_ends_at: string },
  fuseau: string,
): SaisieFenetre {
  const debut = new Date(campagne.pickup_starts_at);
  const fin = new Date(campagne.pickup_ends_at);
  return {
    jour: jourLocal(debut, fuseau),
    jourFin: jourLocal(new Date(fin.getTime() - 1), fuseau),
    heureDebut: heureLocale(debut, fuseau),
    heureFin: heureLocale(fin, fuseau),
  };
}

/** Prix réduit arrondi aux 5 centimes, toujours sous le prix habituel. */
export function prixReduit(regulier: number, reduction: number): number {
  const brut = (regulier * (100 - reduction)) / 100;
  const arrondi = Math.round(brut / 5) * 5;
  return Math.max(0, Math.min(arrondi, regulier - 1));
}

export type EtatCampagne =
  | "brouillon"
  | "programmee"
  | "en_cours"
  | "terminee"
  | "cloturee"
  | "archivee";

export const LIBELLES_ETAT: Record<EtatCampagne, string> = {
  brouillon: "Brouillon",
  programmee: "Programmée",
  en_cours: "En cours",
  terminee: "Terminée",
  cloturee: "Clôturée",
  archivee: "Archivée",
};

export function etatCampagne(
  campagne: { status: string; starts_at: string; ends_at: string; closed_at: string | null },
  maintenant = Date.now(),
): EtatCampagne {
  if (campagne.status === "draft") return "brouillon";
  if (campagne.status === "archived") return "archivee";
  if (campagne.closed_at) return "cloturee";
  if (Date.parse(campagne.ends_at) <= maintenant) return "terminee";
  if (Date.parse(campagne.starts_at) > maintenant) return "programmee";
  return "en_cours";
}
