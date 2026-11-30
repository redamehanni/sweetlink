export const FUSEAU_PAR_DEFAUT = "Europe/Paris";

// Date civile AAAA-MM-JJ dans le fuseau de la boutique.
export function jourLocal(date: Date, fuseau = FUSEAU_PAR_DEFAUT): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: fuseau, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

// « 8 h », « 8 h 30 » : l'écriture des horaires en boutique.
export function formaterHeure(date: Date | string, fuseau = FUSEAU_PAR_DEFAUT): string {
  const parties = new Intl.DateTimeFormat("fr-FR", { timeZone: fuseau, hour: "numeric", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(date));
  const heure = Number(parties.find((partie) => partie.type === "hour")?.value ?? "0");
  const minute = parties.find((partie) => partie.type === "minute")?.value ?? "00";
  return minute === "00" ? `${heure} h` : `${heure} h ${minute}`;
}

export function formaterHeureMurale(valeur: string): string {
  const [heure = "0", minute = "00"] = valeur.split(":");
  return minute === "00" ? `${Number(heure)} h` : `${Number(heure)} h ${minute}`;
}

export function formaterJour(date: Date | string, fuseau = FUSEAU_PAR_DEFAUT): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: fuseau, weekday: "long", day: "numeric", month: "long" }).format(new Date(date));
}

export function formaterDateCivile(jour: string): string {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${jour}T00:00:00Z`),
  );
}

export function formaterDateHeure(date: Date | string, fuseau = FUSEAU_PAR_DEFAUT): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: fuseau,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

function mur(date: Date, fuseau: string): string {
  const parties = new Intl.DateTimeFormat("en-CA", {
    timeZone: fuseau,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const lire = (type: string) => parties.find((partie) => partie.type === type)?.value ?? "00";
  const heure = lire("hour") === "24" ? "00" : lire("hour");
  return `${lire("year")}-${lire("month")}-${lire("day")}T${heure}:${lire("minute")}:${lire("second")}`;
}

/** Instant UTC correspondant à une heure civile dans le fuseau de la boutique. */
export function instantMur(jour: string, heure: string, fuseau: string): Date {
  const vise = new Date(`${jour}T${heure}Z`);
  const ecart = Date.parse(`${mur(vise, fuseau)}Z`) - vise.getTime();
  return new Date(vise.getTime() - ecart);
}

export function jourSuivant(jour: string): string {
  const date = new Date(`${jour}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function bornesJour(jour: string, fuseau = FUSEAU_PAR_DEFAUT): { debut: Date; fin: Date } {
  return {
    debut: instantMur(jour, "00:00:00", fuseau),
    fin: instantMur(jourSuivant(jour), "00:00:00", fuseau),
  };
}
