import { z } from "zod";

export type EtatSirene = "active" | "inactive" | "not_found" | "unavailable";

export type ResultatSirene = {
  etat: EtatSirene;
  siret: string;
  siren: string | null;
  nomCommercial: string | null;
  raisonSociale: string | null;
  adresse: { ligne: string; codePostal: string; ville: string } | null;
  ape: string | null;
  diffusionPartielle: boolean;
};

const texte = z.string().nullish();

const periode = z.looseObject({
  dateFin: texte,
  etatAdministratifEtablissement: texte,
  enseigne1Etablissement: texte,
  denominationUsuelleEtablissement: texte,
  activitePrincipaleEtablissement: texte,
});

const reponseEtablissement = z.looseObject({
  etablissement: z.looseObject({
    siren: z.string(),
    siret: z.string(),
    statutDiffusionEtablissement: texte,
    uniteLegale: z
      .looseObject({
        statutDiffusionUniteLegale: texte,
        denominationUniteLegale: texte,
        denominationUsuelle1UniteLegale: texte,
        nomUniteLegale: texte,
        nomUsageUniteLegale: texte,
        prenom1UniteLegale: texte,
        activitePrincipaleUniteLegale: texte,
      })
      .nullish(),
    adresseEtablissement: z
      .looseObject({
        complementAdresseEtablissement: texte,
        numeroVoieEtablissement: texte,
        indiceRepetitionEtablissement: texte,
        typeVoieEtablissement: texte,
        libelleVoieEtablissement: texte,
        codePostalEtablissement: texte,
        libelleCommuneEtablissement: texte,
      })
      .nullish(),
    periodesEtablissement: z.array(periode).default([]),
  }),
});

const TYPES_VOIE: Record<string, string> = {
  ALL: "allée",
  AV: "avenue",
  BD: "boulevard",
  CAR: "carrefour",
  CHE: "chemin",
  CHS: "chaussée",
  CITE: "cité",
  CRS: "cours",
  ESP: "esplanade",
  FG: "faubourg",
  HAM: "hameau",
  IMP: "impasse",
  LD: "lieu-dit",
  PAS: "passage",
  PL: "place",
  PRV: "parvis",
  PROM: "promenade",
  QUA: "quartier",
  QUAI: "quai",
  RES: "résidence",
  RTE: "route",
  RUE: "rue",
  SEN: "sentier",
  SQ: "square",
  VLA: "villa",
  VOIE: "voie",
};

const PETITS_MOTS = new Set(["de", "des", "du", "la", "le", "les", "et", "aux", "au", "en", "sur", "sous"]);

function diffusable(valeur: string | null | undefined): string | null {
  if (!valeur) return null;
  const propre = valeur.trim();
  if (propre.length === 0 || propre === "[ND]") return null;
  return propre;
}

export function capitaliser(valeur: string, enDebutDePhrase = true): string {
  return valeur
    .toLowerCase()
    .split(/(\s+|-|')/)
    .map((mot, index) => {
      if ((index > 0 || !enDebutDePhrase) && PETITS_MOTS.has(mot)) return mot;
      return mot.charAt(0).toUpperCase() + mot.slice(1);
    })
    .join("");
}

function adresseDe(adresse: z.infer<typeof reponseEtablissement>["etablissement"]["adresseEtablissement"]) {
  if (!adresse) return null;
  const codePostal = diffusable(adresse.codePostalEtablissement);
  const ville = diffusable(adresse.libelleCommuneEtablissement);
  const libelle = diffusable(adresse.libelleVoieEtablissement);
  if (!codePostal || !ville || !libelle) return null;

  const type = diffusable(adresse.typeVoieEtablissement);
  const morceaux = [
    diffusable(adresse.numeroVoieEtablissement),
    diffusable(adresse.indiceRepetitionEtablissement)?.toLowerCase(),
    type ? (TYPES_VOIE[type.toUpperCase()] ?? type.toLowerCase()) : null,
    capitaliser(libelle, false),
  ].filter(Boolean);

  return { ligne: morceaux.join(" ").replace(/^(\d+) ([a-z]) /, "$1$2 "), codePostal, ville: capitaliser(ville) };
}

export function interpreterEtablissement(json: unknown): ResultatSirene | null {
  const lecture = reponseEtablissement.safeParse(json);
  if (!lecture.success) return null;

  const etablissement = lecture.data.etablissement;
  const unite = etablissement.uniteLegale ?? null;
  const periodeCourante =
    etablissement.periodesEtablissement.find((p) => !p.dateFin) ?? etablissement.periodesEtablissement[0];

  const personne = [diffusable(unite?.prenom1UniteLegale), diffusable(unite?.nomUsageUniteLegale ?? unite?.nomUniteLegale)]
    .filter(Boolean)
    .join(" ");
  const raisonSociale = diffusable(unite?.denominationUniteLegale) ?? (personne || null);
  const nomCommercial =
    diffusable(periodeCourante?.enseigne1Etablissement) ??
    diffusable(periodeCourante?.denominationUsuelleEtablissement) ??
    diffusable(unite?.denominationUsuelle1UniteLegale) ??
    raisonSociale;

  return {
    etat: periodeCourante?.etatAdministratifEtablissement === "A" ? "active" : "inactive",
    siret: etablissement.siret,
    siren: etablissement.siren,
    nomCommercial: nomCommercial ? capitaliser(nomCommercial) : null,
    raisonSociale,
    adresse: adresseDe(etablissement.adresseEtablissement),
    ape:
      diffusable(periodeCourante?.activitePrincipaleEtablissement) ??
      diffusable(unite?.activitePrincipaleUniteLegale),
    diffusionPartielle:
      etablissement.statutDiffusionEtablissement === "P" || unite?.statutDiffusionUniteLegale === "P",
  };
}

export function resultatVide(siret: string, etat: "not_found" | "unavailable"): ResultatSirene {
  return {
    etat,
    siret,
    siren: null,
    nomCommercial: null,
    raisonSociale: null,
    adresse: null,
    ape: null,
    diffusionPartielle: false,
  };
}
