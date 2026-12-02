import { describe, expect, it } from "vitest";
import { bornesJour } from "@/lib/dates";
import { messageClient, messageCommercant } from "@/features/notifications/messages";
import { messageCommande } from "@/features/commande/messages";
import { absenceDeclarable, libellesOptions, LIBELLES_MOTIF, rechercheSure, transitionAutorisee } from "./statuts";

describe("client absent", () => {
  const debut = "2026-12-01T08:00:00.000Z";
  const fin = "2026-12-01T08:30:00.000Z";
  const t = (iso: string) => new Date(iso).getTime();

  it("se déclare du début du créneau à 48 h après sa fin", () => {
    expect(absenceDeclarable("confirmed", debut, fin, t("2026-12-01T07:59:59.000Z"))).toBe(false);
    expect(absenceDeclarable("confirmed", debut, fin, t(debut))).toBe(true);
    expect(absenceDeclarable("ready", debut, fin, t("2026-12-03T08:30:00.000Z"))).toBe(true);
    expect(absenceDeclarable("ready", debut, fin, t("2026-12-03T08:30:01.000Z"))).toBe(false);
  });

  it("ne concerne que les commandes acceptées et pas encore remises", () => {
    const pendant = t("2026-12-01T09:00:00.000Z");
    expect(absenceDeclarable("new", debut, fin, pendant)).toBe(false);
    expect(absenceDeclarable("preparing", debut, fin, pendant)).toBe(true);
    expect(absenceDeclarable("picked_up", debut, fin, pendant)).toBe(false);
    expect(absenceDeclarable("cancelled", debut, fin, pendant)).toBe(false);
    expect(absenceDeclarable("confirmed", null, null, pendant)).toBe(false);
  });

  it("affiche le motif d'annulation", () => {
    expect(LIBELLES_MOTIF.no_show).toBe("Client absent");
  });
});

describe("messages des offres", () => {
  it("propose de commander au prix habituel quand l'offre s'arrête", () => {
    for (const code of ["offre_inactive", "offre_indisponible", "offre_epuisee"]) {
      expect(messageCommande(code)).toContain("prix habituel");
    }
    expect(messageCommande("offre_epuisee", "Croissant")).toContain("« Croissant »");
  });

  it("explique le refus d'une seconde commande et du créneau hors offre", () => {
    expect(messageCommande("offre_deja_utilisee")).toContain("déjà en cours");
    expect(messageCommande("creneau_hors_offre")).toContain("créneau de l’offre");
  });
});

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
