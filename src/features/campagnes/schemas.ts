import { z } from "zod";
import { lirePrixCentimes } from "@/features/catalogue/prix";
import { prixReduit, REDUCTIONS } from "@/features/campagnes/intentions";

const entierOptionnel = (max: number, message: string) =>
  z
    .string()
    .trim()
    .transform((texte, contexte) => {
      if (texte === "") return null;
      const valeur = Number(texte);
      if (!Number.isInteger(valeur) || valeur < 1 || valeur > max) {
        contexte.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return valeur;
    });

export const articleOffreSchema = z.object({
  produit: z.uuid(),
  prix: z.string(),
  quantite: entierOptionnel(9999, "Quantité entre 1 et 9999."),
  maxParCommande: entierOptionnel(99, "Maximum par commande entre 1 et 99."),
});

const heure = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide.");
const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide.");

export const campagneSchema = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  intention: z.enum(["unsold", "happy_hour", "first_buyers"]),
  nom: z.string().trim().min(1, "Donnez un nom à l’offre.").max(80, "80 caractères au plus."),
  description: z.string().trim().max(300, "300 caractères au plus."),
  jour,
  jourFin: jour,
  heureDebut: heure,
  heureFin: heure,
  limite: entierOptionnel(10000, "Entre 1 et 10 000 commandes."),
  reduction: z.coerce.number().refine((valeur) => (REDUCTIONS as readonly number[]).includes(valeur), "Réduction invalide."),
  articles: z
    .string()
    .transform((texte, contexte) => {
      try {
        return JSON.parse(texte) as unknown;
      } catch {
        contexte.addIssue({ code: "custom", message: "Choisissez au moins un produit." });
        return z.NEVER;
      }
    })
    .pipe(z.array(articleOffreSchema).min(1, "Choisissez au moins un produit.").max(30, "30 produits au plus.")),
});

export type SaisieCampagne = z.infer<typeof campagneSchema>;

/**
 * Prix de l’offre en centimes : saisi, ou à défaut déduit de la réduction choisie.
 * `null` si la saisie n’est pas un prix lisible.
 */
export function prixArticle(saisie: string, regulier: number, reduction: number): number | null {
  if (saisie.trim() === "") return prixReduit(regulier, reduction);
  return lirePrixCentimes(saisie);
}
