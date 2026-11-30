import { describe, expect, it } from "vitest";
import { bornesJour } from "@/lib/dates";
import { messageClient, messageCommercant } from "@/features/notifications/messages";
import { libellesOptions, rechercheSure, transitionAutorisee } from "./statuts";

describe("transitions commerçant", () => {
  it("suit la matrice existante", () => {
    expect(transitionAutorisee("new", "confirmed")).toBe(true);
    expect(transitionAutorisee("new", "cancelled")).toBe(true);
    expect(transitionAutorisee("confirmed", "preparing")).toBe(true);
    expect(transitionAutorisee("preparing", "ready")).toBe(true);
    expect(transitionAutorisee("ready", "picked_up")).toBe(true);
  });

  it("refuse les sauts et le remboursement", () => {
    expect(transitionAutorisee("new", "ready")).toBe(false);
    expect(transitionAutorisee("pending_payment", "new")).toBe(false);
    expect(transitionAutorisee("picked_up", "refunded")).toBe(false);
    expect(transitionAutorisee("cancelled", "confirmed")).toBe(false);
  });

  it("retire les caractères qui casseraient le filtre", () => {
    expect(rechercheSure("BOU-0002, Lucie%")).toBe("BOU-0002 Lucie");
  });

  it("relit les options enregistrées", () => {
    expect(libellesOptions([
      { option: "Cuisson", valeurs: [{ libelle: "Bien cuite" }] },
      { option: "Message", texte: "Joyeux anniversaire" },
    ])).toEqual(["Cuisson : Bien cuite", "Message : Joyeux anniversaire"]);
  });
});

describe("journée de la boutique", () => {
  it("place minuit de Paris en hiver et en été", () => {
    expect(bornesJour("2026-01-15", "Europe/Paris").debut.toISOString()).toBe("2026-01-14T23:00:00.000Z");
    expect(bornesJour("2026-07-15", "Europe/Paris").debut.toISOString()).toBe("2026-07-14T22:00:00.000Z");
    expect(bornesJour("2026-01-15", "Europe/Paris").fin.toISOString()).toBe("2026-01-15T23:00:00.000Z");
  });
});

describe("e-mails de commande", () => {
  const contenu = {
    numero: "BOU-0002",
    prenom: "Lucie",
    nom: "Fictive",
    totalCentimes: 250,
    retraitDebut: "2026-11-28T08:00:00.000Z",
    retraitFin: "2026-11-28T08:30:00.000Z",
    fuseau: "Europe/Paris",
    suivi: "http://localhost:3000/boutique/commande/jeton",
    fiche: "http://localhost:3000/app/commandes/commande",
  };

  it("dit que le client paie au retrait", () => {
    const message = messageClient(contenu);
    expect(message.sujet).toContain("BOU-0002");
    expect(message.texte).toContain("à payer au retrait");
    expect(message.texte).not.toContain("payé");
  });

  it("donne au commerçant le lien de la fiche", () => {
    const message = messageCommercant(contenu);
    expect(message.texte).toContain("à encaisser au retrait");
    expect(message.texte).toContain(contenu.fiche);
  });
});
