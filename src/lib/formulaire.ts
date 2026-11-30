import type { z } from "zod";

export type EtatFormulaire = {
  statut: "inactif" | "erreur" | "avertissement" | "succes";
  message?: string;
  erreurs?: Record<string, string>;
  valeurs?: Record<string, string>;
  essai?: number;
};

export const ETAT_INITIAL: EtatFormulaire = { statut: "inactif" };

export function erreursDeChamps(erreur: z.ZodError): Record<string, string> {
  const erreurs: Record<string, string> = {};
  for (const probleme of erreur.issues) {
    const champ = String(probleme.path[0] ?? "formulaire");
    erreurs[champ] ??= probleme.message;
  }
  return erreurs;
}
