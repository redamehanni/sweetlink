const PLAFOND_CENTIMES = 999_999;

export function lirePrixCentimes(saisie: string): number | null {
  const propre = saisie.trim().replace(/\s/g, "").replace("€", "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(propre)) return null;
  const [euros, centimes = ""] = propre.split(".");
  const valeur = Number(euros) * 100 + Number(centimes.padEnd(2, "0"));
  if (!Number.isSafeInteger(valeur) || valeur > PLAFOND_CENTIMES) return null;
  return valeur;
}

export function saisirPrix(centimes: number): string {
  const euros = Math.trunc(centimes / 100);
  const reste = Math.abs(centimes % 100);
  if (reste === 0) return String(euros);
  return `${euros},${String(reste).padStart(2, "0")}`;
}

export function formaterPrix(centimes: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(centimes / 100);
}
