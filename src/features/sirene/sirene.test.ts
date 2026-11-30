import { describe, expect, it } from "vitest";
import { REPONSES_FICTIVES, SIRET_FICTIFS } from "./fixtures";
import { capitaliser, interpreterEtablissement } from "./interpreter";

describe("lecture des réponses Sirene", () => {
  it("pré-remplit une boulangerie active", () => {
    const resultat = interpreterEtablissement(REPONSES_FICTIVES[SIRET_FICTIFS.boulangerieActive]);
    expect(resultat).toMatchObject({
      etat: "active",
      siren: "000000018",
      nomCommercial: "Boulangerie Exemple Fictive",
      ape: "10.71C",
      adresse: { ligne: "12 rue des Lilas", codePostal: "69003", ville: "Lyon" },
      diffusionPartielle: false,
    });
  });

  it("ne pré-remplit pas une adresse en diffusion partielle", () => {
    const resultat = interpreterEtablissement(REPONSES_FICTIVES[SIRET_FICTIFS.diffusionPartielle]);
    expect(resultat?.etat).toBe("active");
    expect(resultat?.adresse).toBeNull();
    expect(resultat?.diffusionPartielle).toBe(true);
  });

  it("signale un établissement fermé", () => {
    expect(interpreterEtablissement(REPONSES_FICTIVES[SIRET_FICTIFS.etablissementFerme])?.etat).toBe("inactive");
  });

  it("conserve le code APE sans en faire un refus", () => {
    const resultat = interpreterEtablissement(REPONSES_FICTIVES[SIRET_FICTIFS.activiteNonAlimentaire]);
    expect(resultat?.etat).toBe("active");
    expect(resultat?.ape).toBe("62.01Z");
  });

  it("refuse une réponse illisible", () => {
    expect(interpreterEtablissement({ header: { statut: 200 } })).toBeNull();
    expect(interpreterEtablissement("texte")).toBeNull();
  });

  it("lit un entrepreneur individuel sans dénomination", () => {
    const resultat = interpreterEtablissement({
      etablissement: {
        siren: "000000018",
        siret: "00000001800010",
        uniteLegale: { denominationUniteLegale: null, prenom1UniteLegale: "MARIE", nomUniteLegale: "MARTIN" },
        adresseEtablissement: {
          numeroVoieEtablissement: "5",
          indiceRepetitionEtablissement: "B",
          typeVoieEtablissement: "PL",
          libelleVoieEtablissement: "DU MARCHE",
          codePostalEtablissement: "13001",
          libelleCommuneEtablissement: "MARSEILLE",
        },
        periodesEtablissement: [{ dateFin: null, etatAdministratifEtablissement: "A" }],
      },
    });
    expect(resultat?.nomCommercial).toBe("Marie Martin");
    expect(resultat?.adresse?.ligne).toBe("5b place du Marche");
  });

  it("met en forme les libellés en capitales", () => {
    expect(capitaliser("SAINT-ETIENNE")).toBe("Saint-Etienne");
    expect(capitaliser("RUE DE LA PAIX")).toBe("Rue de la Paix");
  });
});
