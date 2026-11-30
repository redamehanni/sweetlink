import { formaterPrix } from "@/features/catalogue/prix";
import { libelleRetrait } from "@/features/commande/creneaux";

export type ContenuMessage = {
  numero: string;
  prenom: string;
  nom: string;
  totalCentimes: number;
  retraitDebut: string | null;
  retraitFin: string | null;
  fuseau: string;
  suivi: string | null;
  fiche: string;
};

export function messageClient(contenu: ContenuMessage): { sujet: string; texte: string } {
  const retrait = contenu.retraitDebut && contenu.retraitFin
    ? libelleRetrait(contenu.retraitDebut, contenu.retraitFin, contenu.fuseau)
    : "le créneau indiqué sur votre confirmation";
  return {
    sujet: `Commande ${contenu.numero} reçue`,
    texte: [
      `Bonjour ${contenu.prenom},`,
      "",
      `Votre commande ${contenu.numero} est bien reçue.`,
      `Retrait : ${retrait}.`,
      `Montant : ${formaterPrix(contenu.totalCentimes)}, à payer au retrait.`,
      contenu.suivi ? `Suivre la commande : ${contenu.suivi}` : "",
      "",
      "La boutique vous confirmera la préparation.",
    ].filter((ligne) => ligne !== "").join("\n"),
  };
}

export function messageCommercant(contenu: ContenuMessage): { sujet: string; texte: string } {
  const retrait = contenu.retraitDebut && contenu.retraitFin
    ? libelleRetrait(contenu.retraitDebut, contenu.retraitFin, contenu.fuseau)
    : "créneau non précisé";
  return {
    sujet: `Nouvelle commande ${contenu.numero}`,
    texte: [
      `Nouvelle commande ${contenu.numero}.`,
      `Client : ${contenu.prenom} ${contenu.nom}.`,
      `Retrait : ${retrait}.`,
      `Montant : ${formaterPrix(contenu.totalCentimes)}, à encaisser au retrait.`,
      `Ouvrir la commande : ${contenu.fiche}`,
    ].join("\n"),
  };
}
