import { describe, expect, it } from "vitest";
import {
  calculerFenetres,
  etatCampagne,
  prixReduit,
  saisieDepuis,
  saisieParDefaut,
  type SaisieFenetre,
} from "./intentions";

const PARIS = "Europe/Paris";
const saisie = (champs: Partial<SaisieFenetre>): SaisieFenetre => ({
  jour: "2026-12-01",
  jourFin: "2026-12-01",
  heureDebut: "16:00",
  heureFin: "18:00",
  ...champs,
});

describe("invendus", () => {
  // Mardi 1er décembre 2026, 14 h à Paris (13 h UTC).
  const maintenant = new Date("2026-12-01T13:00:00Z");

  it("ouvre le retrait tout de suite et le ferme à l’heure choisie, aujourd’hui", () => {
    const resultat = calculerFenetres("unsold", saisie({ heureFin: "19:00" }), maintenant, PARIS);
    expect(resultat).toEqual({
      ok: true,
      fenetres: {
        debut: maintenant,
        fin: new Date("2026-12-01T18:00:00Z"),
        retraitDebut: maintenant,
        retraitFin: new Date("2026-12-01T18:00:00Z"),
      },
    });
  });

  it("ignore le jour saisi : les invendus se retirent le jour même", () => {
    const resultat = calculerFenetres("unsold", saisie({ jour: "2026-12-05", heureFin: "19:00" }), maintenant, PARIS);
    expect(resultat.ok && resultat.fenetres.retraitFin.toISOString()).toBe("2026-12-01T18:00:00.000Z");
  });

  it("refuse une heure de fin déjà passée", () => {
    expect(calculerFenetres("unsold", saisie({ heureFin: "13:30" }), maintenant, PARIS)).toEqual({
      ok: false,
      erreur: "heure_passee",
    });
  });

  it("prend le jour du fuseau de la boutique, pas celui du serveur", () => {
    // 23 h 30 UTC le 1er = 0 h 30 le 2 à Paris.
    const tard = new Date("2026-12-01T23:30:00Z");
    const resultat = calculerFenetres("unsold", saisie({ heureFin: "02:00" }), tard, PARIS);
    expect(resultat.ok && resultat.fenetres.retraitFin.toISOString()).toBe("2026-12-02T01:00:00.000Z");
  });
});

describe("happy hour", () => {
  const maintenant = new Date("2026-12-01T09:00:00Z");

  it("retrait sur une seule plage datée (S10)", () => {
    const resultat = calculerFenetres("happy_hour", saisie({ jour: "2026-12-03" }), maintenant, PARIS);
    expect(resultat.ok && resultat.fenetres).toEqual({
      debut: maintenant,
      fin: new Date("2026-12-03T17:00:00Z"),
      retraitDebut: new Date("2026-12-03T15:00:00Z"),
      retraitFin: new Date("2026-12-03T17:00:00Z"),
    });
  });

  it("refuse des heures inversées ou égales", () => {
    expect(calculerFenetres("happy_hour", saisie({ heureDebut: "18:00", heureFin: "18:00" }), maintenant, PARIS)).toEqual({
      ok: false,
      erreur: "heures_inversees",
    });
  });

  it("refuse un jour passé et un jour au-delà de 14 jours", () => {
    expect(calculerFenetres("happy_hour", saisie({ jour: "2026-11-30" }), maintenant, PARIS)).toEqual({
      ok: false,
      erreur: "jour_passe",
    });
    expect(calculerFenetres("happy_hour", saisie({ jour: "2026-12-15" }), maintenant, PARIS).ok).toBe(true);
    expect(calculerFenetres("happy_hour", saisie({ jour: "2026-12-16" }), maintenant, PARIS)).toEqual({
      ok: false,
      erreur: "trop_loin",
    });
  });

  it("refuse une plage du jour déjà terminée", () => {
    const soir = new Date("2026-12-01T18:30:00Z");
    expect(calculerFenetres("happy_hour", saisie({}), soir, PARIS)).toEqual({ ok: false, erreur: "heure_passee" });
  });

  it("garde l’heure murale au changement d’heure d’été", () => {
    const mars = new Date("2027-03-25T09:00:00Z");
    const resultat = calculerFenetres("happy_hour", saisie({ jour: "2027-03-29", heureDebut: "16:00", heureFin: "18:00" }), mars, PARIS);
    // Le 29 mars 2027, Paris est en UTC+2.
    expect(resultat.ok && resultat.fenetres.retraitDebut.toISOString()).toBe("2027-03-29T14:00:00.000Z");
  });
});

describe("premiers acheteurs", () => {
  const maintenant = new Date("2026-12-01T09:00:00Z");

  it("retrait du début du premier jour à la fin du dernier, heure de Paris", () => {
    const resultat = calculerFenetres("first_buyers", saisie({ jour: "2026-12-02", jourFin: "2026-12-04" }), maintenant, PARIS);
    expect(resultat.ok && resultat.fenetres).toEqual({
      debut: maintenant,
      fin: new Date("2026-12-04T23:00:00Z"),
      retraitDebut: new Date("2026-12-01T23:00:00Z"),
      retraitFin: new Date("2026-12-04T23:00:00Z"),
    });
  });

  it("refuse des jours inversés et un dernier jour trop lointain", () => {
    expect(calculerFenetres("first_buyers", saisie({ jour: "2026-12-04", jourFin: "2026-12-02" }), maintenant, PARIS)).toEqual({
      ok: false,
      erreur: "jours_inverses",
    });
    expect(calculerFenetres("first_buyers", saisie({ jour: "2026-12-02", jourFin: "2026-12-20" }), maintenant, PARIS)).toEqual({
      ok: false,
      erreur: "trop_loin",
    });
  });

  it("propose demain par défaut", () => {
    expect(saisieParDefaut("first_buyers", maintenant, PARIS)).toMatchObject({ jour: "2026-12-02", jourFin: "2026-12-02" });
  });
});

describe("modification d’un brouillon", () => {
  it("retrouve la saisie murale depuis les instants enregistrés", () => {
    const saisie = { jour: "2026-12-03", jourFin: "2026-12-03", heureDebut: "16:00", heureFin: "18:30" };
    const resultat = calculerFenetres("happy_hour", saisie, new Date("2026-12-01T09:00:00Z"), PARIS);
    if (!resultat.ok) throw new Error("fenêtre refusée");
    expect(
      saisieDepuis(
        {
          pickup_starts_at: resultat.fenetres.retraitDebut.toISOString(),
          pickup_ends_at: resultat.fenetres.retraitFin.toISOString(),
        },
        PARIS,
      ),
    ).toEqual(saisie);
  });

  it("le dernier jour des premiers acheteurs reste le jour choisi", () => {
    expect(
      saisieDepuis({ pickup_starts_at: "2026-12-01T23:00:00Z", pickup_ends_at: "2026-12-04T23:00:00Z" }, PARIS),
    ).toMatchObject({ jour: "2026-12-02", jourFin: "2026-12-04" });
  });
});

describe("prix réduit", () => {
  it("arrondit aux 5 centimes", () => {
    expect(prixReduit(120, 30)).toBe(85);
    expect(prixReduit(250, 20)).toBe(200);
    expect(prixReduit(1290, 50)).toBe(645);
  });

  it("reste toujours sous le prix habituel", () => {
    expect(prixReduit(5, 10)).toBe(4);
    expect(prixReduit(1, 10)).toBe(0);
  });
});

describe("état d’une campagne", () => {
  const base = {
    status: "published",
    starts_at: "2026-12-01T08:00:00Z",
    ends_at: "2026-12-01T18:00:00Z",
    closed_at: null,
  };
  const a = (iso: string) => Date.parse(iso);

  it("suit le cycle de vie", () => {
    expect(etatCampagne({ ...base, status: "draft" }, a("2026-12-01T10:00:00Z"))).toBe("brouillon");
    expect(etatCampagne(base, a("2026-12-01T07:00:00Z"))).toBe("programmee");
    expect(etatCampagne(base, a("2026-12-01T10:00:00Z"))).toBe("en_cours");
    expect(etatCampagne(base, a("2026-12-01T18:00:00Z"))).toBe("terminee");
    expect(etatCampagne({ ...base, closed_at: "2026-12-01T12:00:00Z" }, a("2026-12-01T13:00:00Z"))).toBe("cloturee");
    expect(etatCampagne({ ...base, status: "archived" }, a("2026-12-01T13:00:00Z"))).toBe("archivee");
  });
});
