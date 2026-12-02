import { z } from "zod";
import { estIllustrationId } from "@/illustrations/registry";
import { ALLERGENES, MODES_IMAGE, SORTES, STATUTS, TYPES_OPTION } from "./constantes";
import { lirePrixCentimes } from "./prix";

const prix = z.string().trim().min(1, "Indiquez un prix.").refine((valeur) => lirePrixCentimes(valeur) !== null, {
  message: "Indiquez un prix en euros, par exemple 1,30.",
});

export const categorieSchema = z.object({
  nom: z.string().trim().min(1, "Indiquez un nom.").max(80, "80 caractères maximum."),
  sorte: z.enum(SORTES, { error: "Choisissez un type de catégorie." }),
  illustration: z
    .string()
    .trim()
    .refine((valeur) => valeur === "" || estIllustrationId(valeur), { message: "Illustration inconnue." }),
  visible: z.boolean(),
});

export const produitSchema = z.object({
  nom: z.string().trim().min(1, "Indiquez un nom.").max(80, "80 caractères maximum."),
  description: z.string().trim().max(1000, "1000 caractères maximum."),
  prix,
  categorieId: z.uuid("Choisissez une catégorie."),
  statut: z.enum(STATUTS, { error: "Choisissez un statut." }),
  illustration: z
    .string()
    .trim()
    .refine((valeur) => valeur === "" || estIllustrationId(valeur), { message: "Illustration inconnue." }),
  modeImage: z.enum(MODES_IMAGE, { error: "Choisissez un mode d'affichage." }),
  allergenes: z.array(z.enum(ALLERGENES)).max(14),
  note: z.string().trim().max(300, "300 caractères maximum."),
  maxParCommande: z
    .string()
    .trim()
    .refine((valeur) => valeur === "" || (/^\d{1,3}$/.test(valeur) && Number(valeur) > 0), {
      message: "Indiquez un nombre entre 1 et 999, ou laissez vide.",
    }),
  quotaJour: z
    .string()
    .trim()
    .refine((valeur) => valeur === "" || (/^\d{1,4}$/.test(valeur) && Number(valeur) > 0), {
      message: "Indiquez un nombre entre 1 et 9999, ou laissez vide.",
    }),
  misEnAvant: z.boolean(),
  confirmerPrix: z.boolean(),
});

export const nouveauProduitSchema = z.object({
  nom: z.string().trim().min(1, "Indiquez un nom.").max(80, "80 caractères maximum."),
  prix,
  categorieId: z.uuid("Choisissez une catégorie."),
});

export const optionSchema = z
  .object({
    nom: z.string().trim().min(1, "Indiquez un nom.").max(80, "80 caractères maximum."),
    type: z.enum(TYPES_OPTION, { error: "Choisissez un type de choix." }),
    obligatoire: z.boolean(),
    longueur: z.string().trim(),
  })
  .superRefine((valeur, contexte) => {
    if (valeur.type !== "text") return;
    if (!/^\d{1,3}$/.test(valeur.longueur) || Number(valeur.longueur) < 1 || Number(valeur.longueur) > 200) {
      contexte.addIssue({
        code: "custom",
        path: ["longueur"],
        message: "Indiquez une longueur entre 1 et 200 caractères.",
      });
    }
  });

export const valeurSchema = z.object({
  libelle: z.string().trim().min(1, "Indiquez un libellé.").max(80, "80 caractères maximum."),
  supplement: z.string().trim().refine((valeur) => valeur === "" || lirePrixCentimes(valeur) !== null, {
    message: "Indiquez un supplément en euros, ou laissez vide.",
  }),
});
