import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";

// France métropolitaine et DROM : Guadeloupe, Martinique, Guyane, La Réunion, Mayotte.
const PAYS_AUTORISES: CountryCode[] = ["FR", "GP", "MQ", "GF", "RE", "YT"];

export type MobileValide = { e164: string; national: string };

export function lireMobile(saisie: string): MobileValide | null {
  const texte = saisie.trim();
  if (texte.length < 8 || texte.length > 24) return null;

  for (const pays of PAYS_AUTORISES) {
    const numero = parsePhoneNumberFromString(texte, pays);
    if (!numero || !numero.isValid()) continue;
    if (!numero.country || !PAYS_AUTORISES.includes(numero.country)) continue;
    if (numero.getType() !== "MOBILE") continue;
    return { e164: numero.number, national: numero.formatNational() };
  }
  return null;
}

// Téléphone de la boutique : fixe ou mobile, France et DROM.
export function lireTelephone(saisie: string): MobileValide | null {
  const texte = saisie.trim();
  if (texte.length < 8 || texte.length > 24) return null;

  for (const pays of PAYS_AUTORISES) {
    const numero = parsePhoneNumberFromString(texte, pays);
    if (!numero || !numero.isValid()) continue;
    if (!numero.country || !PAYS_AUTORISES.includes(numero.country)) continue;
    return { e164: numero.number, national: numero.formatNational() };
  }
  return null;
}

export function masquerMobile(e164: string): string {
  const groupes = (parsePhoneNumberFromString(e164)?.formatNational() ?? e164).split(" ");
  if (groupes.length < 3) return "•• •• •• ••";
  return groupes.map((groupe, index) => (index === 0 || index === groupes.length - 1 ? groupe : "••")).join(" ");
}
