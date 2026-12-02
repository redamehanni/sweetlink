import "server-only";
import type { Intention } from "@/features/campagnes/intentions";
import { creerClientPublic } from "@/lib/supabase/public";

export type ArticleOffre = {
  produitId: string;
  prix: number;
  prixHabituel: number;
  restant: number | null;
  maxParCommande: number | null;
};

export type OffreVitrine = {
  id: string;
  slug: string;
  nom: string;
  description: string;
  intention: Intention;
  debut: string;
  fin: string;
  retraitDebut: string;
  retraitFin: string;
  placesLimite: number | null;
  placesRestantes: number | null;
  articles: ArticleOffre[];
};

const COLONNES = `
  id, slug, name, description, intent, starts_at, ends_at,
  pickup_starts_at, pickup_ends_at, orders_limit, orders_reserved,
  campaign_items (product_id, price_cents, reference_price_cents, quantity_limit, quantity_reserved, max_per_order)
` as const;

type Ligne = {
  id: string;
  slug: string;
  name: string;
  description: string;
  intent: Intention;
  starts_at: string;
  ends_at: string;
  pickup_starts_at: string;
  pickup_ends_at: string;
  orders_limit: number | null;
  orders_reserved: number;
  campaign_items: {
    product_id: string;
    price_cents: number;
    reference_price_cents: number;
    quantity_limit: number | null;
    quantity_reserved: number;
    max_per_order: number | null;
  }[];
};

function versVitrine(ligne: Ligne): OffreVitrine {
  return {
    id: ligne.id,
    slug: ligne.slug,
    nom: ligne.name,
    description: ligne.description,
    intention: ligne.intent,
    debut: ligne.starts_at,
    fin: ligne.ends_at,
    retraitDebut: ligne.pickup_starts_at,
    retraitFin: ligne.pickup_ends_at,
    placesLimite: ligne.orders_limit,
    placesRestantes: ligne.orders_limit === null ? null : Math.max(0, ligne.orders_limit - ligne.orders_reserved),
    articles: ligne.campaign_items.map((article) => ({
      produitId: article.product_id,
      prix: article.price_cents,
      prixHabituel: article.reference_price_cents,
      restant: article.quantity_limit === null ? null : Math.max(0, article.quantity_limit - article.quantity_reserved),
      maxParCommande: article.max_per_order,
    })),
  };
}

/**
 * Offre publiée et non terminée, lue avec la clé anonyme : la RLS masque les
 * brouillons, les offres clôturées et celles dont la fin est passée.
 * À appeler après `connection()` : les compteurs changent à chaque commande.
 */
export async function lireOffre(businessId: string, slug: string): Promise<OffreVitrine | null> {
  if (!/^[a-z0-9](-?[a-z0-9])*$/.test(slug) || slug.length > 60) return null;
  const { data, error } = await creerClientPublic()
    .from("campaigns")
    .select(COLONNES)
    .eq("business_id", businessId)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error("Lecture de l’offre impossible");
  return data ? versVitrine(data) : null;
}

/** Offres en cours (commencées) de la boutique, pour le panier. */
export async function lireOffresEnCours(businessId: string): Promise<OffreVitrine[]> {
  const { data, error } = await creerClientPublic()
    .from("campaigns")
    .select(COLONNES)
    .eq("business_id", businessId)
    .lte("starts_at", new Date().toISOString());
  if (error) throw new Error("Lecture des offres impossible");
  return (data ?? []).map((ligne) => versVitrine(ligne));
}
