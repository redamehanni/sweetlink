import type { Intention } from "@/features/campagnes/intentions";
import { formaterHeure, formaterJour, jourLocal } from "@/lib/dates";

type Fenetre = { intent: Intention; pickup_starts_at: string; pickup_ends_at: string };

/** Phrase de retrait d’une offre, dans le fuseau de la boutique. */
export function libelleFenetre(campagne: Fenetre, fuseau: string, maintenant = new Date()): string {
  const debut = new Date(campagne.pickup_starts_at);
  const fin = new Date(campagne.pickup_ends_at);

  if (campagne.intent === "first_buyers") {
    const dernier = new Date(fin.getTime() - 1);
    if (jourLocal(debut, fuseau) === jourLocal(dernier, fuseau)) return `Retrait le ${formaterJour(debut, fuseau)}`;
    return `Retrait du ${formaterJour(debut, fuseau)} au ${formaterJour(dernier, fuseau)}`;
  }

  const jour =
    jourLocal(fin, fuseau) === jourLocal(maintenant, fuseau) ? "aujourd’hui" : `le ${formaterJour(fin, fuseau)}`;
  if (campagne.intent === "unsold" || debut.getTime() <= maintenant.getTime()) {
    return `Retrait ${jour} jusqu’à ${formaterHeure(fin, fuseau)}`;
  }
  return `Retrait ${jour} de ${formaterHeure(debut, fuseau)} à ${formaterHeure(fin, fuseau)}`;
}

/** Pièces encore disponibles au prix de l’offre ; `null` sans limite. */
export function piecesRestantes(article: { quantity_limit: number | null; quantity_reserved: number }): number | null {
  if (article.quantity_limit === null) return null;
  return Math.max(0, article.quantity_limit - article.quantity_reserved);
}

export function placesRestantes(campagne: { orders_limit: number | null; orders_reserved: number }): number | null {
  if (campagne.orders_limit === null) return null;
  return Math.max(0, campagne.orders_limit - campagne.orders_reserved);
}
