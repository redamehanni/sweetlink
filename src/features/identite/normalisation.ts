import { DOMAINES_JETABLES } from "./emails-jetables";

const DOMAINES_GMAIL = new Set(["gmail.com", "googlemail.com"]);

export function normaliserEmail(email: string): string {
  const propre = email.trim().toLowerCase();
  const arobase = propre.lastIndexOf("@");
  if (arobase < 1) return propre;

  let local = propre.slice(0, arobase);
  let domaine = propre.slice(arobase + 1);

  local = local.split("+")[0];
  if (DOMAINES_GMAIL.has(domaine)) {
    local = local.replaceAll(".", "");
    domaine = "gmail.com";
  }
  return `${local}@${domaine}`;
}

export function domaineEmail(email: string): string {
  return email.trim().toLowerCase().split("@").pop() ?? "";
}

export function emailJetable(email: string): boolean {
  const domaine = domaineEmail(email);
  if (DOMAINES_JETABLES.has(domaine)) return true;
  const parent = domaine.split(".").slice(-2).join(".");
  return DOMAINES_JETABLES.has(parent);
}

const ABREVIATIONS: Record<string, string> = {
  avenue: "av",
  boulevard: "bd",
  place: "pl",
  chemin: "che",
  route: "rte",
  allee: "all",
  impasse: "imp",
  faubourg: "fg",
  square: "sq",
  passage: "pas",
  saint: "st",
  sainte: "ste",
  bis: "b",
  ter: "t",
};

export function sansAccents(texte: string): string {
  return texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function normaliserAdresse(ligne: string, codePostal: string, ville: string): string {
  const mots = sansAccents(`${ligne} ${codePostal} ${ville}`)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((mot) => ABREVIATIONS[mot] ?? mot);
  return mots.join(" ");
}

export function slugifier(texte: string): string {
  return sansAccents(texte)
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}
