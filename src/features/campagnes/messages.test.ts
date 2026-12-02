import { describe, expect, it } from "vitest";
import { lireOffreRetenue } from "@/features/commande/use-offre";
import { messageCampagne } from "./messages";

describe("messages des offres", () => {
  it("nomme le produit concerné", () => {
    expect(messageCampagne("campagne_invalide", "prix:Croissant")).toContain("de Croissant");
    expect(messageCampagne("campagne_invalide", "quantite:Éclair")).toContain("Éclair");
    expect(messageCampagne("stock_insuffisant", "Baguette")).toContain("de Baguette");
  });

  it("explique les refus de cycle de vie et de droit", () => {
    expect(messageCampagne("campagne_figee")).toContain("Clôturez-la");
    expect(messageCampagne("offre_indisponible")).toContain("Starter");
    expect(messageCampagne("campagne_invalide", "limite")).toContain("combien de commandes");
    expect(messageCampagne("inconnu")).toContain("n’a pas abouti");
  });
});

describe("offre retenue", () => {
  const id = "d8111111-1111-4111-8111-111111111111";
  const maintenant = Date.parse("2026-12-01T12:00:00Z");

  it("garde l’offre et ses prix d’affichage jusqu’à sa fin", () => {
    const produit = "a8111111-1111-4111-8111-111111111111";
    const retenue = lireOffreRetenue(
      JSON.stringify({ id, expire: "2026-12-01T18:00:00Z", articles: [{ produitId: produit, prix: 80, maxParCommande: 2 }, { produitId: 3 }] }),
      maintenant,
    );
    expect(retenue?.id).toBe(id);
    expect([...(retenue?.articles ?? [])]).toEqual([[produit, { prix: 80, restant: null, maxParCommande: 2 }]]);
    expect(lireOffreRetenue(JSON.stringify({ id, expire: "2026-12-01T11:00:00Z" }), maintenant)).toBeNull();
  });

  it("ignore un stockage absent ou altéré", () => {
    expect(lireOffreRetenue(null, maintenant)).toBeNull();
    expect(lireOffreRetenue("pas du json", maintenant)).toBeNull();
    expect(lireOffreRetenue(JSON.stringify({ id: "x", expire: "2026-12-02T00:00:00Z" }), maintenant)).toBeNull();
  });
});
