import "server-only";
import { cache } from "react";
import { exigerUtilisateur } from "@/features/auth/session";
import type { Database } from "@/lib/supabase/database.types";
import { creerClientServeur } from "@/lib/supabase/server";

type Role = Database["public"]["Enums"]["member_role"];

export type EntrepriseCatalogue = {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  logo_path: string | null;
  onboarding_step: number;
  status: Database["public"]["Enums"]["business_status"];
};

export const lireAdhesion = cache(async () => {
  const utilisateur = await exigerUtilisateur();
  const supabase = await creerClientServeur();
  const { data, error } = await supabase
    .from("business_members")
    .select("role, businesses (id, name, slug, city, logo_path, onboarding_step, status)")
    .eq("user_id", utilisateur.id)
    .limit(1)
    .maybeSingle();

  if (error) throw new Error("Lecture de la boutique impossible");
  const entreprise = data?.businesses;
  if (!data || !entreprise) return null;

  const role: Role = data.role;
  return {
    supabase,
    role,
    peutEcrire: role === "owner" || role === "manager",
    estProprietaire: role === "owner",
    entreprise,
  };
});

const SELECTION_PRODUIT = `
  id, name, description, base_price_cents, status, needs_review, template_key,
  illustration_id, image_mode, allergens, allergen_note, max_per_order, is_featured, position, category_id,
  product_images (id, storage_path, alt, is_primary, position),
  product_store_availability (store_id, daily_quota),
  product_options (
    id, name, option_type, is_required, max_length, min_select, max_select, position,
    product_option_values (id, label, price_delta_cents, is_available, position)
  )
` as const;

function parPosition<T extends { position: number }>(lignes: T[]): T[] {
  return [...lignes].sort((a, b) => a.position - b.position || 0);
}

export function urlMedia(chemin: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return `${base}/storage/v1/object/public/business-media/${chemin}`;
}

export const lireCatalogue = cache(async () => {
  const adhesion = await lireAdhesion();
  if (!adhesion) return null;

  const [categories, modeles] = await Promise.all([
    adhesion.supabase
      .from("product_categories")
      .select(`id, name, position, kind, is_visible, illustration_id, template_key, products (${SELECTION_PRODUIT})`)
      .eq("business_id", adhesion.entreprise.id)
      .order("position"),
    adhesion.supabase.from("catalog_template_products").select("key", { count: "exact", head: true }),
  ]);

  if (categories.error || modeles.error) throw new Error("Lecture du catalogue impossible");

  const triees = (categories.data ?? []).map((categorie) => ({
    ...categorie,
    products: parPosition(categorie.products ?? []).map((produit) => ({
      ...produit,
      product_images: parPosition(produit.product_images ?? []),
      product_options: parPosition(produit.product_options ?? []).map((option) => ({
        ...option,
        product_option_values: parPosition(option.product_option_values ?? []),
      })),
    })),
  }));

  return { ...adhesion, categories: triees, nombreModeles: modeles.count ?? 0 };
});

export const lireProduit = cache(async (id: string) => {
  const adhesion = await lireAdhesion();
  if (!adhesion) return null;

  const [produit, categories] = await Promise.all([
    adhesion.supabase
      .from("products")
      .select(SELECTION_PRODUIT)
      .eq("id", id)
      .eq("business_id", adhesion.entreprise.id)
      .maybeSingle(),
    adhesion.supabase
      .from("product_categories")
      .select("id, name, illustration_id")
      .eq("business_id", adhesion.entreprise.id)
      .order("position"),
  ]);

  if (produit.error || categories.error) throw new Error("Lecture du produit impossible");
  if (!produit.data) return { ...adhesion, produit: null, categories: categories.data ?? [] };

  return {
    ...adhesion,
    categories: categories.data ?? [],
    produit: {
      ...produit.data,
      product_images: parPosition(produit.data.product_images ?? []),
      product_options: parPosition(produit.data.product_options ?? []).map((option) => ({
        ...option,
        product_option_values: parPosition(option.product_option_values ?? []),
      })),
    },
  };
});

export const lireCompteurs = cache(async (businessId: string) => {
  const adhesion = await lireAdhesion();
  if (!adhesion) return null;
  const supabase = adhesion.supabase;
  const [total, aRevoir, enLigne] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }).eq("business_id", businessId),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("business_id", businessId).eq("needs_review", true),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("business_id", businessId).eq("status", "active"),
  ]);
  if (total.error || aRevoir.error || enLigne.error) throw new Error("Lecture du catalogue impossible");
  return { total: total.count ?? 0, aRevoir: aRevoir.count ?? 0, enLigne: enLigne.count ?? 0 };
});
