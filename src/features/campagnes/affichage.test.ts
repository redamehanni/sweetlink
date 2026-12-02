import { describe, expect, it } from "vitest";
import { libelleFenetre, piecesRestantes, placesRestantes } from "./affichage";

const PARIS = "Europe/Paris";
const maintenant = new Date("2026-12-01T13:00:00Z");

describe("libellé du retrait", () => {
  it("invendus : aujourd’hui jusqu’à l’heure de fin", () => {
    expect(
      libelleFenetre(
        { intent: "unsold", pickup_starts_at: "2026-12-01T13:00:00Z", pickup_ends_at: "2026-12-01T18:00:00Z" },
        PARIS,
        maintenant,
      ),
    ).toBe("Retrait aujourd’hui jusqu’à 19 h");
  });

  it("happy hour à venir : jour et plage", () => {
    expect(
      libelleFenetre(
        { intent: "happy_hour", pickup_starts_at: "2026-12-03T15:00:00Z", pickup_ends_at: "2026-12-03T17:30:00Z" },
        PARIS,
        maintenant,
      ),
    ).toBe("Retrait le jeudi 3 décembre de 16 h à 18 h 30");
  });

  it("premiers acheteurs : du premier au dernier jour, sans déborder sur minuit", () => {
    expect(
      libelleFenetre(
        { intent: "first_buyers", pickup_starts_at: "2026-12-01T23:00:00Z", pickup_ends_at: "2026-12-04T23:00:00Z" },
        PARIS,
        maintenant,
      ),
    ).toBe("Retrait du mercredi 2 décembre au vendredi 4 décembre");
    expect(
      libelleFenetre(
        { intent: "first_buyers", pickup_starts_at: "2026-12-01T23:00:00Z", pickup_ends_at: "2026-12-02T23:00:00Z" },
        PARIS,
        maintenant,
      ),
    ).toBe("Retrait le mercredi 2 décembre");
  });
});

describe("restes", () => {
  it("compte les pièces et places restantes sans descendre sous zéro", () => {
    expect(piecesRestantes({ quantity_limit: 10, quantity_reserved: 3 })).toBe(7);
    expect(piecesRestantes({ quantity_limit: 2, quantity_reserved: 3 })).toBe(0);
    expect(piecesRestantes({ quantity_limit: null, quantity_reserved: 3 })).toBeNull();
    expect(placesRestantes({ orders_limit: 5, orders_reserved: 5 })).toBe(0);
    expect(placesRestantes({ orders_limit: null, orders_reserved: 0 })).toBeNull();
  });
});
