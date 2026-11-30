import { z } from "zod";
import { lireMobile } from "@/features/identite/telephone";

export const motDePasseSchema = z
  .string()
  .min(10, "10 caractères minimum.")
  .max(128, "128 caractères maximum.")
  .regex(/[A-Za-z]/, "Au moins une lettre.")
  .regex(/[0-9]/, "Au moins un chiffre.");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Adresse trop longue.")
  .pipe(z.email("Adresse email invalide."));

export const inscriptionSchema = z.object({
  nomComplet: z.string().trim().min(2, "Indiquez votre nom.").max(120, "120 caractères maximum."),
  email: emailSchema,
  motDePasse: motDePasseSchema,
  mobile: z
    .string()
    .trim()
    .transform((valeur, contexte) => {
      const mobile = lireMobile(valeur);
      if (!mobile) {
        contexte.addIssue({ code: "custom", message: "Numéro de mobile français invalide (06, 07 ou DROM)." });
        return z.NEVER;
      }
      return mobile.e164;
    }),
  conditions: z.literal("on", { error: "Vous devez accepter le traitement décrit ci-dessous." }),
});

export const connexionSchema = z.object({
  email: emailSchema,
  motDePasse: z.string().min(1, "Indiquez votre mot de passe.").max(128),
});

export const emailSeulSchema = z.object({ email: emailSchema });

export const nouveauMotDePasseSchema = z
  .object({ motDePasse: motDePasseSchema, confirmation: z.string() })
  .refine((valeurs) => valeurs.motDePasse === valeurs.confirmation, {
    message: "Les deux mots de passe sont différents.",
    path: ["confirmation"],
  });
