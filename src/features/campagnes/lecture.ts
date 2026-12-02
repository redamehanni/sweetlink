import "server-only";
import { cache } from "react";
import { lireContexte } from "@/features/commandes/lecture";
import type { Database } from "@/lib/supabase/database.types";

type Bilan = Database["public"]["Functions"]["bilans_campagnes"]["Returns"][number];

const COLONNES_CAMPAGNE = `
  id, name, slug, description, intent, status, starts_at, ends_at,
  pickup_starts_at, pickup_ends_at, orders_limit, orders_reserved,
  published_at, closed_at, created_at,
  campaign_items (
    id, product_id, price_cents, reference_price_cents,
    quantity_limit, quantity_reserved, max_per_order,
    products (name)
  )
` as const;

const BILAN_VIDE = {
  commandes: 0,
  pieces: 0,
  montant_commande_cents: 0,
  montant_retire_cents: 0,
  remise_cents: 0,
  annulations: 0,
  absences: 0,
};

function indexerBilans(bilans: Bilan[] | null) {
  return new Map((bilans ?? []).map((bilan) => [bilan.campaign_id, bilan]));
}

export const lireCampagnes = cache(async () => {
  const contexte = await lireContexte();
  if (!contexte) return null;
  const { supabase, entreprise } = contexte;

  const [droit, campagnes, bilans] = await Promise.all([
    supabase.rpc("droit_campagnes", { p_business: entreprise.id }),
    supabase
      .from("campaigns")
      .select(COLONNES_CAMPAGNE)
      .eq("business_id", entreprise.id)
      .order("created_at", { ascending: false }),
    supabase.rpc("bilans_campagnes", { p_business: entreprise.id }),
  ]);
  if (droit.error || campagnes.error || bilans.error) throw new Error("Lecture des offres impossible");

  const parCampagne = indexerBilans(bilans.data);
  return {
    ...contexte,
    droit: droit.data === true,
    campagnes: (campagnes.data ?? []).map((campagne) => ({
      ...campagne,
      bilan: parCampagne.get(campagne.id) ?? { campaign_id: campagne.id, ...BILAN_VIDE },
    })),
  };
});

export type CampagneLue = NonNullable<Awaited<ReturnType<typeof lireCampagnes>>>["campagnes"][number];

export async function lireCampagne(id: string) {
  const espace = await lireCampagnes();
  if (!espace) return null;
  const campagne = espace.campagnes.find((ligne) => ligne.id === id) ?? null;
  return { ...espace, campagne };
}

export type ProduitOffre = {
  id: string;
  nom: string;
  categorie: string;
  prix: number;
  quotaJour: number | null;
};

/** Produits en vente dans l’établissement de la vitrine, au prix habituel de cet établissement. */
export const lireProduitsOffre = cache(async () => {
  const contexte = await lireContexte();
  if (!contexte) return null;
  const { supabase, entreprise } = contexte;

  const magasin = await supabase
    .from("stores")
    .select("id")
    .eq("business_id", entreprise.id)
    .eq("is_active", true)
    .order("position")
    .limit(1)
    .maybeSingle();
  if (magasin.error) throw new Error("Lecture de l’établissement impossible");
  if (!magasin.data) return { ...contexte, magasinId: null, produits: [] as ProduitOffre[] };
  const magasinId = magasin.data.id;

  const { data, error } = await supabase
    .from("products")
    .select(
      "id, name, base_price_cents, position, product_categories (name, position, is_visible), product_store_availability (store_id, is_available, price_override_cents, daily_quota)",
    )
    .eq("business_id", entreprise.id)
    .eq("status", "active")
    .order("position");
  if (error) throw new Error("Lecture du catalogue impossible");

  const produits = (data ?? [])
    .map((produit) => {
      const disponibilite = produit.product_store_availability.find((ligne) => ligne.store_id === magasinId);
      if (disponibilite && !disponibilite.is_available) return null;
      if (!produit.product_categories?.is_visible) return null;
      return {
        id: produit.id,
        nom: produit.name,
        categorie: produit.product_categories?.name ?? "",
        ordre: (produit.product_categories?.position ?? 0) * 10_000 + produit.position,
        prix: disponibilite?.price_override_cents ?? produit.base_price_cents,
        quotaJour: disponibilite?.daily_quota ?? null,
      };
    })
    .filter((produit) => produit !== null)
    .sort((a, b) => a.ordre - b.ordre)
    .map((produit): ProduitOffre => ({
      id: produit.id,
      nom: produit.nom,
      categorie: produit.categorie,
      prix: produit.prix,
      quotaJour: produit.quotaJour,
    }));

  return { ...contexte, magasinId, produits };
});
