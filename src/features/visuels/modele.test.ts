import { afterEach, describe, expect, it, vi } from "vitest";
import { modeleVisuel, type BoutiquePourVisuel, type OffrePourVisuel } from "./modele";

const boutique: BoutiquePourVisuel = {
  slug: "aux-delices",
  nom: "Aux Délices",
  fuseau: "Europe/Paris",
  ville: "Lyon",
  produits: new Map([
    ["p1", { nom: "Croissant", illustrationId: "croissant_classic" }],
    ["p2", { nom: "Tradition", illustrationId: "baguette_tradition" }],
    ["p3", { nom: "Éclair", illustrationId: "eclair_chocolat" }],
    ["p4", { nom: "Flan", illustrationId: "flan" }],
    ["p5", { nom: "Cookie", illustrationId: "cookie" }],
  ]),
};

const offre: OffrePourVisuel = {
  slug: "happy-hour-ab12",
  nom: "Happy hour du mardi",
  intention: "happy_hour",
  retraitDebut: "2026-12-01T09:00:00Z",
  retraitFin: "2026-12-01T11:00:00Z",
  placesLimite: null,
  articles: [
    { produitId: "p2", prix: 110, prixHabituel: 140 },
    { produitId: "p1", prix: 100, prixHabituel: 125 },
  ],
};

afterEach(() => {
  vi.useRealTimers();
});

describe("modeleVisuel", () => {
  it("reprend les noms, les prix et la fenêtre de l’offre, dans l’ordre de la vitrine", () => {
    const modele = modeleVisuel(offre, boutique, "https://sweetlink.fr/");
    expect(modele.articles).toEqual([
      { nom: "Croissant", prix: "1,00 €", prixHabituel: "1,25 €", sticker: "/illustrations/viennoiseries/croissant_classic.webp" },
      { nom: "Tradition", prix: "1,10 €", prixHabituel: "1,40 €", sticker: "/illustrations/boulangerie/baguette_tradition.webp" },
    ]);
    expect(modele.titre).toBe("Happy hour");
    expect(modele.nom).toBe("Happy hour du mardi");
    expect(modele.boutique).toBe("Aux Délices");
    expect(modele.ville).toBe("Lyon");
    expect(modele.retrait).toBe("Retrait le mardi 1 décembre de 10\u00a0h à 12\u00a0h");
    expect(modele.lien).toEqual({ boutique: "sweetlink.fr/aux-delices", offre: "/offre/happy-hour-ab12" });
  });

  it("annonce la plus forte remise, précédée de « jusqu’à » quand elles diffèrent", () => {
    expect(modeleVisuel(offre, boutique, "").reduction).toEqual({ pourcentage: 21, jusqua: true });
    const uniforme = { ...offre, articles: [{ produitId: "p1", prix: 100, prixHabituel: 200 }] };
    expect(modeleVisuel(uniforme, boutique, "").reduction).toEqual({ pourcentage: 50, jusqua: false });
  });

  it("ne dépend pas de l’heure de génération", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T08:00:00Z"));
    const leJour = modeleVisuel(offre, boutique, "https://sweetlink.fr");
    vi.setSystemTime(new Date("2026-11-28T15:00:00Z"));
    expect(modeleVisuel(offre, boutique, "https://sweetlink.fr")).toEqual(leJour);
  });

  it("titre les premiers acheteurs avec la limite de commandes", () => {
    const premiers = { ...offre, intention: "first_buyers" as const, placesLimite: 12 };
    expect(modeleVisuel(premiers, boutique, "").titre).toBe("Pour les 12 premiers");
    expect(modeleVisuel({ ...offre, intention: "unsold" }, boutique, "").titre).toBe("Derniers du jour");
  });

  it("montre quatre produits au plus et compte les autres, sans les produits masqués", () => {
    const grande = {
      ...offre,
      articles: ["p1", "p2", "p3", "p4", "p5", "masque"].map((produitId) => ({ produitId, prix: 100, prixHabituel: 150 })),
    };
    const modele = modeleVisuel(grande, boutique, "");
    expect(modele.articles.map((article) => article.nom)).toEqual(["Croissant", "Tradition", "Éclair", "Flan"]);
    expect(modele.autres).toBe(1);
  });

  it("remplace les espaces fines de Intl, absentes des polices du visuel", () => {
    const cher = { ...offre, articles: [{ produitId: "p1", prix: 123_450, prixHabituel: 150_000 }] };
    const [article] = modeleVisuel(cher, boutique, "").articles;
    expect(article.prix).toBe("1 234,50 €");
    expect(article.prixHabituel).toBe("1 500,00 €");
  });
});
