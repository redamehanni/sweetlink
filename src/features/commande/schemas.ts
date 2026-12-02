import { z } from "zod";
import { lireTelephone } from "@/features/identite/telephone";
import { panierSchema } from "./panier";

export const coordonneesSchema = z.object({
  prenom: z.string().trim().min(1, "Indiquez votre prénom.").max(60, "60 caractères au plus."),
  nom: z.string().trim().min(1, "Indiquez votre nom.").max(60, "60 caractères au plus."),
  email: z.string().trim().toLowerCase().max(254, "Adresse trop longue.").pipe(z.email("Adresse e-mail invalide.")),
  telephone: z
    .string()
    .trim()
    .transform((valeur, contexte) => {
      const numero = lireTelephone(valeur);
      if (!numero) {
        contexte.addIssue({ code: "custom", message: "Numéro de téléphone français invalide." });
        return z.NEVER;
      }
      return numero.e164;
    }),
  commentaire: z.string().trim().max(500, "500 caractères au plus."),
});

export const commandeSchema = coordonneesSchema.extend({
  slug: z.string().regex(/^[a-z0-9](-?[a-z0-9])*$/),
  cle: z.uuid(),
  creneau: z.iso.datetime({ offset: true, message: "Choisissez un créneau de retrait." }),
  conditions: z.literal("on", { message: "Acceptez les conditions pour commander." }),
  panier: z
    .string()
    .max(100_000)
    .transform((texte, contexte) => {
      try {
        return JSON.parse(texte) as unknown;
      } catch {
        contexte.addIssue({ code: "custom", message: "Panier illisible." });
        return z.NEVER;
      }
    })
    .pipe(panierSchema.min(1, "Votre panier est vide.")),
  campagne: z
    .union([z.literal(""), z.uuid()])
    .default("")
    .transform((valeur) => valeur || null),
});

export type Commande = z.infer<typeof commandeSchema>;
