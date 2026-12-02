import { describe, expect, it } from "vitest";
import type { ProduitVitrine } from "@/features/boutique/types";
import { plageSchema, reglagesSchema } from "@/features/horaires/schemas";
import { creneauxDansFenetre, grouperCreneaux, libelleRetrait } from "./creneaux";
import { messageCommande } from "./messages";
import { ajouterLigne, calculerPanier, changerQuantite, cleLigne, lireStockage, verifierChoix } from "./panier";
import { commandeSchema } from "./schemas";

const CUISSON = "11111111-1111-4111-8111-111111111111";
const GARNITURES = "22222222-2222-4222-8222-222222222222";
const MESSAGE = "33333333-3333-4333-8333-333333333333";
const BIEN_CUITE = "44444444-4444-4444-8444-000000000001";
const DOREE = "44444444-4444-4444-8444-000000000002";
const GRAINES = "44444444-4444-4444-8444-000000000003";
const NOIX = "44444444-4444-4444-8444-000000000004";
const OLIVES = "44444444-4444-4444-8444-000000000005";

const tradition: ProduitVitrine = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  nom: "Tradition",
  description: "",
  prix: 250,
  illustrationId: null,
  categorieIllustrationId: null,
  modeImage: "auto",
  photoUrl: null,
  allergenes: ["gluten"],
  noteAllergenes: null,
  maxParCommande: 4,
  enAvant: false,
  options: [
    {
      id: CUISSON,
      nom: "Cuisson",
      type: "single",
      obligatoire: true,
      min: null,
      max: null,
      longueurMax: null,
      valeurs: [
        { id: BIEN_CUITE, libelle: "Bien cuite", supplement: 0, disponible: true },
        { id: DOREE, libelle: "Dorée", supplement: 20, disponible: false },
      ],
    },
    {
      id: GARNITURES,
      nom: "Garnitures",
      type: "multiple",
      obligatoire: false,
      min: null,
      max: 2,
      longueurMax: null,
      valeurs: [
        { id: GRAINES, libelle: "Graines", supplement: 50, disponible: true },
        { id: NOIX, libelle: "Noix", supplement: 30, disponible: true },
        { id: OLIVES, libelle: "Olives", supplement: 10, disponible: true },
      ],
    },
    { id: MESSAGE, nom: "Message", type: "text", obligatoire: false, min: null, max: null, longueurMax: 10, valeurs: [] },
  ],
};

const croissant: ProduitVitrine = { ...tradition, id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", nom: "Croissant", prix: 120, maxParCommande: null, options: [] };

describe("verifierChoix", () => {
  it("additionne les suppléments et résume les choix", () => {
    const resultat = verifierChoix(tradition, [
      { option: CUISSON, valeurs: [BIEN_CUITE] },
      { option: GARNITURES, valeurs: [GRAINES, NOIX] },
      { option: MESSAGE, valeurs: [], texte: " Bravo " },
    ]);
    expect(resultat.probleme).toBeNull();
    expect(resultat.unitaire).toBe(330);
    expect(resultat.resume).toEqual(["Cuisson : Bien cuite", "Garnitures : Graines, Noix", "Message : « Bravo »"]);
  });

  it("exige les choix obligatoires", () => {
    expect(verifierChoix(tradition, []).probleme).toContain("Cuisson");
  });

  it("refuse un choix épuisé, un choix de trop, un texte trop long ou une option inconnue", () => {
    expect(verifierChoix(tradition, [{ option: CUISSON, valeurs: [DOREE] }]).probleme).toContain("plus disponible");
    expect(
      verifierChoix(tradition, [
        { option: CUISSON, valeurs: [BIEN_CUITE] },
        { option: GARNITURES, valeurs: [GRAINES, NOIX, OLIVES] },
      ]).probleme,
    ).toContain("2 choix au plus");
    expect(
      verifierChoix(tradition, [
        { option: CUISSON, valeurs: [BIEN_CUITE] },
        { option: MESSAGE, valeurs: [], texte: "Joyeux anniversaire" },
      ]).probleme,
    ).toContain("trop long");
    expect(verifierChoix(croissant, [{ option: CUISSON, valeurs: [BIEN_CUITE] }]).probleme).toContain("ne correspond plus");
  });
});

describe("panier", () => {
  it("regroupe deux ajouts identiques, quel que soit l'ordre des choix", () => {
    let lignes = ajouterLigne([], tradition.id, [{ option: GARNITURES, valeurs: [NOIX, GRAINES] }, { option: CUISSON, valeurs: [BIEN_CUITE] }], 1);
    lignes = ajouterLigne(lignes, tradition.id, [{ option: CUISSON, valeurs: [BIEN_CUITE] }, { option: GARNITURES, valeurs: [GRAINES, NOIX] }], 2);
    expect(lignes).toHaveLength(1);
    expect(lignes[0].quantite).toBe(3);
    expect(cleLigne(tradition.id, [{ option: MESSAGE, valeurs: [], texte: "  " }])).toBe(cleLigne(tradition.id, []));
  });

  it("calcule le total et signale le dépassement de quantité maximale", () => {
    let lignes = ajouterLigne([], croissant.id, [], 3);
    lignes = ajouterLigne(lignes, tradition.id, [{ option: CUISSON, valeurs: [BIEN_CUITE] }], 2);
    const produits = new Map([tradition, croissant].map((produit) => [produit.id, produit]));

    const panier = calculerPanier(produits, lignes);
    expect(panier.total).toBe(3 * 120 + 2 * 250);
    expect(panier.nombre).toBe(5);
    expect(panier.valide).toBe(true);

    const trop = calculerPanier(produits, changerQuantite(lignes, lignes[1].cle, 5));
    expect(trop.valide).toBe(false);
    expect(trop.lignes[1].probleme).toContain("4 au plus");
  });

  it("signale un produit retiré de la boutique", () => {
    const panier = calculerPanier(new Map(), ajouterLigne([], croissant.id, [], 1));
    expect(panier.valide).toBe(false);
    expect(panier.lignes[0].probleme).toContain("plus proposé");
  });

  it("applique le prix de l’offre aux seuls produits concernés, suppléments compris (S6)", () => {
    let lignes = ajouterLigne([], tradition.id, [{ option: CUISSON, valeurs: [BIEN_CUITE] }, { option: GARNITURES, valeurs: [GRAINES] }], 2);
    lignes = ajouterLigne(lignes, croissant.id, [], 3);
    const produits = new Map([tradition, croissant].map((produit) => [produit.id, produit]));
    const offre = new Map([[tradition.id, { prix: 150, restant: null, maxParCommande: null }]]);

    const panier = calculerPanier(produits, lignes, offre);
    expect(panier.lignes[0]).toMatchObject({ unitaire: 200, habituel: 300, enOffre: true });
    expect(panier.lignes[1]).toMatchObject({ unitaire: 120, habituel: 120, enOffre: false });
    expect(panier.total).toBe(2 * 200 + 3 * 120);
  });

  it("ne dépasse jamais le prix habituel avec l’offre", () => {
    const lignes = ajouterLigne([], croissant.id, [], 1);
    const produits = new Map([[croissant.id, croissant]]);
    const panier = calculerPanier(produits, lignes, new Map([[croissant.id, { prix: 500, restant: null, maxParCommande: null }]]));
    expect(panier.lignes[0].unitaire).toBe(120);
  });

  it("prévient quand l’offre est limitée par commande ou presque épuisée", () => {
    const lignes = ajouterLigne([], croissant.id, [], 3);
    const produits = new Map([[croissant.id, croissant]]);
    expect(
      calculerPanier(produits, lignes, new Map([[croissant.id, { prix: 80, restant: null, maxParCommande: 2 }]])).lignes[0].probleme,
    ).toBe("2 au plus avec l’offre.");
    expect(
      calculerPanier(produits, lignes, new Map([[croissant.id, { prix: 80, restant: 1, maxParCommande: null }]])).lignes[0].probleme,
    ).toBe("Plus que 1 au prix de l’offre.");
    expect(
      calculerPanier(produits, lignes, new Map([[croissant.id, { prix: 80, restant: 0, maxParCommande: null }]])).lignes[0].probleme,
    ).toBe("Plus de pièce au prix de l’offre.");
  });

  it("retire une ligne à zéro et ignore un stockage corrompu", () => {
    const lignes = ajouterLigne([], croissant.id, [], 1);
    expect(changerQuantite(lignes, lignes[0].cle, 0)).toEqual([]);
    expect(lireStockage("pas du json")).toEqual([]);
    expect(lireStockage(JSON.stringify([{ produitId: "x" }]))).toEqual([]);
    expect(lireStockage(JSON.stringify(lignes))).toEqual(lignes);
  });
});

describe("créneaux", () => {
  it("groupe par jour local et nomme aujourd'hui et demain", () => {
    const jours = grouperCreneaux(
      [
        { debut: "2027-03-27T07:00:00.000Z", fin: "2027-03-27T07:30:00.000Z", restant: 2 },
        { debut: "2027-03-27T07:30:00.000Z", fin: "2027-03-27T08:00:00.000Z", restant: null },
        { debut: "2027-03-28T06:00:00.000Z", fin: "2027-03-28T06:30:00.000Z", restant: 1 },
        { debut: "2027-03-30T06:00:00.000Z", fin: "2027-03-30T06:30:00.000Z", restant: 1 },
      ],
      "Europe/Paris",
      new Date("2027-03-27T05:00:00.000Z"),
    );
    expect(jours.map((jour) => jour.jour)).toEqual(["2027-03-27", "2027-03-28", "2027-03-30"]);
    expect(jours[0].libelle).toBe("Aujourd’hui, samedi 27 mars");
    expect(jours[1].libelle).toBe("Demain, dimanche 28 mars");
    expect(jours[2].libelle).toBe("Mardi 30 mars");
    expect(jours[0].creneaux.map((creneau) => creneau.heure)).toEqual(["8 h", "8 h 30"]);
    expect(jours[1].creneaux[0].heure).toBe("8 h");
  });

  it("ne garde que les créneaux contenus dans la fenêtre de l’offre", () => {
    const jours = grouperCreneaux(
      [
        { debut: "2027-03-27T14:30:00.000Z", fin: "2027-03-27T15:00:00.000Z", restant: null },
        { debut: "2027-03-27T15:00:00.000Z", fin: "2027-03-27T15:30:00.000Z", restant: null },
        { debut: "2027-03-27T16:30:00.000Z", fin: "2027-03-27T17:00:00.000Z", restant: null },
        { debut: "2027-03-28T15:00:00.000Z", fin: "2027-03-28T15:30:00.000Z", restant: null },
      ],
      "Europe/Paris",
      new Date("2027-03-27T05:00:00.000Z"),
    );
    const filtres = creneauxDansFenetre(jours, "2027-03-27T15:00:00.000Z", "2027-03-27T17:00:00.000Z");
    expect(filtres.map((jour) => jour.jour)).toEqual(["2027-03-27"]);
    expect(filtres[0].creneaux.map((creneau) => creneau.debut)).toEqual(["2027-03-27T15:00:00.000Z", "2027-03-27T16:30:00.000Z"]);
  });

  it("formule la fenêtre de retrait", () => {
    expect(libelleRetrait("2027-10-31T07:00:00Z", "2027-10-31T07:15:00Z", "Europe/Paris")).toBe(
      "Dimanche 31 octobre, entre 8 h et 8 h 15",
    );
  });
});

describe("formulaire de commande", () => {
  const base = {
    slug: "boulangerie-test",
    cle: "c0000000-0000-4000-8000-000000000001",
    creneau: "2027-03-28T06:00:00.000Z",
    conditions: "on",
    panier: JSON.stringify(ajouterLigne([], croissant.id, [], 2)),
    prenom: " Lucie ",
    nom: "Fictive",
    email: " Lucie.Fictive@Example.test ",
    telephone: "06 12 34 56 78",
    commentaire: "",
  };

  it("normalise les coordonnées", () => {
    const resultat = commandeSchema.safeParse(base);
    expect(resultat.success).toBe(true);
    if (!resultat.success) return;
    expect(resultat.data.prenom).toBe("Lucie");
    expect(resultat.data.email).toBe("lucie.fictive@example.test");
    expect(resultat.data.telephone).toBe("+33612345678");
    expect(resultat.data.panier).toHaveLength(1);
  });

  it("refuse un panier vide, un créneau absent, des conditions non acceptées, un numéro invalide", () => {
    expect(commandeSchema.safeParse({ ...base, panier: "[]" }).success).toBe(false);
    expect(commandeSchema.safeParse({ ...base, creneau: "" }).success).toBe(false);
    expect(commandeSchema.safeParse({ ...base, conditions: "" }).success).toBe(false);
    expect(commandeSchema.safeParse({ ...base, telephone: "123" }).success).toBe(false);
    expect(commandeSchema.safeParse({ ...base, panier: "{" }).success).toBe(false);
  });

  it("transmet l’offre seulement si son identifiant est valide", () => {
    const sans = commandeSchema.safeParse(base);
    expect(sans.success && sans.data.campagne).toBeNull();
    const avec = commandeSchema.safeParse({ ...base, campagne: "d8111111-1111-4111-8111-111111111111" });
    expect(avec.success && avec.data.campagne).toBe("d8111111-1111-4111-8111-111111111111");
    expect(commandeSchema.safeParse({ ...base, campagne: "pas-un-id" }).success).toBe(false);
  });

  it("traduit chaque refus de la base en français", () => {
    expect(messageCommande("creneau_complet")).toContain("complet");
    expect(messageCommande("quota_produit", "Fraisier")).toContain("Fraisier");
    expect(messageCommande("limite_commandes")).toContain("limite");
    expect(messageCommande("code_inconnu")).toContain("n’a pas abouti");
  });
});

describe("horaires", () => {
  it("valide une plage et refuse une fin avant le début", () => {
    expect(plageSchema.safeParse({ jours: ["1", "2"], debut: "07:00", fin: "13:00" }).success).toBe(true);
    expect(plageSchema.safeParse({ jours: ["1"], debut: "13:00", fin: "07:00" }).success).toBe(false);
    expect(plageSchema.safeParse({ jours: [], debut: "07:00", fin: "13:00" }).success).toBe(false);
  });

  it("accepte une capacité vide (illimitée) et refuse zéro", () => {
    expect(reglagesSchema.parse({ duree: "15", capacite: "", delai: "30", horizon: "7" }).capacite).toBeNull();
    expect(reglagesSchema.safeParse({ duree: "15", capacite: "0", delai: "30", horizon: "7" }).success).toBe(false);
    expect(reglagesSchema.safeParse({ duree: "17", capacite: "", delai: "30", horizon: "7" }).success).toBe(false);
  });
});
