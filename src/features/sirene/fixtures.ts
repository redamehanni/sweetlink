// Réponses Sirene FICTIVES, au format de l'API 3.11, pour le développement local et les tests.
// Les SIREN commencent par 0000 : aucune entreprise réelle ne porte ces numéros.
// Ce canal est refusé hors développement (src/lib/env/validate.ts).

export const SIRET_FICTIFS = {
  boulangerieActive: "00000001800010",
  diffusionPartielle: "00000002600013",
  etablissementFerme: "00000003400017",
  activiteNonAlimentaire: "00000004200010",
  sireneIndisponible: "00000005900014",
} as const;

function etablissement(options: {
  siret: string;
  etat: "A" | "F";
  enseigne: string | null;
  denomination: string;
  ape: string;
  diffusion: "O" | "P";
  adresse: { numero: string; type: string; libelle: string; codePostal: string; commune: string } | null;
}) {
  const nd = "[ND]";
  return {
    header: { statut: 200, message: "OK" },
    etablissement: {
      siren: options.siret.slice(0, 9),
      nic: options.siret.slice(9),
      siret: options.siret,
      statutDiffusionEtablissement: options.diffusion,
      uniteLegale: {
        statutDiffusionUniteLegale: options.diffusion,
        denominationUniteLegale: options.denomination,
        denominationUsuelle1UniteLegale: null,
        nomUniteLegale: null,
        nomUsageUniteLegale: null,
        prenom1UniteLegale: null,
        activitePrincipaleUniteLegale: options.ape,
      },
      adresseEtablissement: options.adresse
        ? {
            complementAdresseEtablissement: null,
            numeroVoieEtablissement: options.adresse.numero,
            indiceRepetitionEtablissement: null,
            typeVoieEtablissement: options.adresse.type,
            libelleVoieEtablissement: options.adresse.libelle,
            codePostalEtablissement: options.adresse.codePostal,
            libelleCommuneEtablissement: options.adresse.commune,
          }
        : {
            complementAdresseEtablissement: nd,
            numeroVoieEtablissement: nd,
            indiceRepetitionEtablissement: nd,
            typeVoieEtablissement: nd,
            libelleVoieEtablissement: nd,
            codePostalEtablissement: nd,
            libelleCommuneEtablissement: nd,
          },
      periodesEtablissement: [
        {
          dateFin: null,
          etatAdministratifEtablissement: options.etat,
          enseigne1Etablissement: options.enseigne,
          denominationUsuelleEtablissement: null,
          activitePrincipaleEtablissement: options.ape,
        },
      ],
    },
  };
}

export const REPONSES_FICTIVES: Record<string, unknown> = {
  [SIRET_FICTIFS.boulangerieActive]: etablissement({
    siret: SIRET_FICTIFS.boulangerieActive,
    etat: "A",
    enseigne: "BOULANGERIE EXEMPLE FICTIVE",
    denomination: "SOCIETE FICTIVE DE DEMONSTRATION",
    ape: "10.71C",
    diffusion: "O",
    adresse: { numero: "12", type: "RUE", libelle: "DES LILAS", codePostal: "69003", commune: "LYON" },
  }),
  [SIRET_FICTIFS.diffusionPartielle]: etablissement({
    siret: SIRET_FICTIFS.diffusionPartielle,
    etat: "A",
    enseigne: null,
    denomination: "PATISSERIE DEMO FICTIVE",
    ape: "10.71D",
    diffusion: "P",
    adresse: null,
  }),
  [SIRET_FICTIFS.etablissementFerme]: etablissement({
    siret: SIRET_FICTIFS.etablissementFerme,
    etat: "F",
    enseigne: "ANCIEN FOURNIL FICTIF",
    denomination: "ANCIEN FOURNIL FICTIF",
    ape: "10.71C",
    diffusion: "O",
    adresse: { numero: "3", type: "AV", libelle: "JEAN JAURES", codePostal: "31000", commune: "TOULOUSE" },
  }),
  [SIRET_FICTIFS.activiteNonAlimentaire]: etablissement({
    siret: SIRET_FICTIFS.activiteNonAlimentaire,
    etat: "A",
    enseigne: null,
    denomination: "AGENCE INFORMATIQUE FICTIVE",
    ape: "62.01Z",
    diffusion: "O",
    adresse: { numero: "8", type: "BD", libelle: "VOLTAIRE", codePostal: "75011", commune: "PARIS" },
  }),
};
