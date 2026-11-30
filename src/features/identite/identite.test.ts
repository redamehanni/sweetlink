import { describe, expect, it } from "vitest";
import { SIRET_FICTIFS } from "@/features/sirene/fixtures";
import { emailJetable, normaliserAdresse, normaliserEmail, slugifier } from "./normalisation";
import { luhnValide, nettoyerNumero, sirenDuSiret, sirenValide, siretValide } from "./siret";
import { lireMobile } from "./telephone";

describe("SIRET et SIREN", () => {
  it("valide la clé de Luhn", () => {
    expect(luhnValide("79927398713")).toBe(true);
    expect(luhnValide("79927398710")).toBe(false);
    expect(luhnValide("12a4")).toBe(false);
  });

  it("accepte les SIRET fictifs de développement", () => {
    for (const siret of Object.values(SIRET_FICTIFS)) {
      expect(siretValide(siret)).toBe(true);
      expect(sirenValide(sirenDuSiret(siret))).toBe(true);
    }
  });

  it("refuse une faute de frappe", () => {
    expect(siretValide("00000001800011")).toBe(false);
    expect(siretValide("0000000180001")).toBe(false);
    expect(siretValide("0000000180001A")).toBe(false);
  });

  it("applique l'exception officielle de La Poste", () => {
    expect(siretValide("35600000000048")).toBe(true);
    expect(siretValide("35600000000001")).toBe(true);
    expect(siretValide("35600000000002")).toBe(false);
  });

  it("nettoie les espaces et les points", () => {
    expect(nettoyerNumero("000 000 018 00010")).toBe("00000001800010");
    expect(nettoyerNumero("000.000.018-00010")).toBe("00000001800010");
  });
});

describe("mobiles France et DROM", () => {
  it("accepte un mobile métropolitain sous plusieurs formes", () => {
    expect(lireMobile("06 12 34 56 78")?.e164).toBe("+33612345678");
    expect(lireMobile("+33 7 56 12 34 56")?.e164).toBe("+33756123456");
    expect(lireMobile("0033612345678")?.e164).toBe("+33612345678");
  });

  it("accepte les mobiles des DROM", () => {
    expect(lireMobile("0690 12 34 56")?.e164).toBe("+590690123456");
    expect(lireMobile("0696 12 34 56")?.e164).toBe("+596696123456");
    expect(lireMobile("0692 12 34 56")?.e164).toBe("+262692123456");
  });

  it("refuse un fixe, un numéro étranger ou un texte", () => {
    expect(lireMobile("01 23 45 67 89")).toBeNull();
    expect(lireMobile("+44 7700 900123")).toBeNull();
    expect(lireMobile("bonjour")).toBeNull();
  });
});

describe("normalisations", () => {
  it("rapproche les variantes d'un même email", () => {
    expect(normaliserEmail(" Jean.Dupont+essai@GMail.com ")).toBe("jeandupont@gmail.com");
    expect(normaliserEmail("jean.dupont@googlemail.com")).toBe("jeandupont@gmail.com");
    expect(normaliserEmail("jean.dupont+promo@orange.fr")).toBe("jean.dupont@orange.fr");
  });

  it("repère les domaines jetables", () => {
    expect(emailJetable("test@yopmail.com")).toBe(true);
    expect(emailJetable("test@sub.mailinator.com")).toBe(true);
    expect(emailJetable("contact@boulangerie.fr")).toBe(false);
  });

  it("rapproche deux écritures d'une même adresse", () => {
    expect(normaliserAdresse("12, Avenue Jean-Jaurès", "69007", "LYON")).toBe(
      normaliserAdresse("12 av jean jaures", "69007", "Lyon"),
    );
    expect(normaliserAdresse("3 rue Sainte-Catherine", "33000", "Bordeaux")).toBe("3 rue ste catherine 33000 bordeaux");
  });

  it("produit un slug d'URL propre", () => {
    expect(slugifier("Boulangerie L’Épi d’Or !")).toBe("boulangerie-lepi-dor");
    expect(slugifier("   ")).toBe("");
    expect(slugifier("a".repeat(60))).toHaveLength(40);
  });
});
