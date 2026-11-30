import { z } from "zod";
import { DELAIS_PREPARATION, DUREES_CRENEAU } from "./constantes";

const heure = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Indiquez une heure, par exemple 07:30.");

export const reglagesSchema = z.object({
  duree: z.coerce
    .number()
    .int()
    .refine((valeur) => (DUREES_CRENEAU as readonly number[]).includes(valeur), "Durée de créneau non proposée."),
  capacite: z
    .string()
    .trim()
    .regex(/^\d{0,3}$/, "Indiquez un nombre entier, ou laissez vide.")
    .transform((valeur) => (valeur === "" ? null : Number(valeur)))
    .refine((valeur) => valeur === null || valeur >= 1, "Au moins une commande par créneau."),
  delai: z.coerce
    .number()
    .int()
    .refine((valeur) => DELAIS_PREPARATION.some((delai) => delai.minutes === valeur), "Délai non proposé."),
  horizon: z.coerce.number().int("Nombre de jours entier.").min(1, "Au moins 1 jour.").max(60, "60 jours au plus."),
});

export const plageSchema = z
  .object({
    jours: z.array(z.coerce.number().int().min(1).max(7)).min(1, "Choisissez au moins un jour."),
    debut: heure,
    fin: heure,
  })
  .refine((plage) => plage.fin > plage.debut, { path: ["fin"], message: "La fin doit être après le début." });

export const fermetureSchema = z.object({
  date: z.iso.date("Choisissez une date."),
  motif: z.string().trim().max(120, "120 caractères au plus."),
});
