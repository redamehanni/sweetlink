import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { tagAdresse, tagBoutique } from "@/features/boutique/cache";
import type { Boutique, CategorieVitrine } from "@/features/boutique/types";
import { urlMedia } from "@/features/catalogue/lecture";
import { creerClientPublic } from "@/lib/supabase/public";
import { configAffichee, lireConfig } from "@/themes/schema";

const ADRESSE = /^[a-z0-9](-?[a-z0-9])*$/;

function parPosition<T extends { position: number }>(lignes: T[] | null | undefined): T[] {
  return [...(lignes ?? [])].sort((a, b) => a.position - b.position);
}

// Lecture publique (clé anonyme, RLS) : seules les données publiées remontent.
export async function lireBoutique(slugBrut: string): Promise<Boutique | null> {
  "use cache";
  const slug = slugBrut.toLowerCase();
  cacheTag(tagAdresse(slug));
  cacheLife("hours");
  if (slug.length < 3 || slug.length > 48 || !ADRESSE.test(slug)) return null;

  const supabase = creerClientPublic();
  const entreprise = await supabase
    .from("business_public")
    .select("id, slug, name, description, logo_path, cover_path, instagram_handle, phone, timezone, pickup_payment_enabled, order_terms")
    .eq("slug", slug)
    .maybeSingle();
  if (entreprise.error) throw new Error("Lecture de la boutique impossible");
  const donnees = entreprise.data;
  if (!donnees?.id || !donnees.slug || !donnees.name) return null;
  cacheTag(tagBoutique(donnees.id));

  const [magasin, categories, theme] = await Promise.all([
    supabase
      .from("stores")
      .select("id, name, address_line, postal_code, city, store_hours (weekday, kind, opens_at, closes_at)")
      .eq("business_id", donnees.id)
      .eq("is_active", true)
      .order("position")
      .limit(1)
      .maybeSingle(),
    supabase
      .from("product_categories")
      .select(
        `id, name, position, illustration_id,
         products (
           id, name, description, base_price_cents, illustration_id, image_mode, allergens, allergen_note,
           max_per_order, is_featured, position,
           product_images (storage_path, is_primary, position),
           product_options (
             id, name, option_type, is_required, min_select, max_select, max_length, position,
             product_option_values (id, label, price_delta_cents, is_available, position)
           ),
           product_store_availability (store_id, price_override_cents)
         )`,
      )
      .eq("business_id", donnees.id)
      .order("position"),
    supabase.from("storefront_themes").select("config").eq("business_id", donnees.id).eq("kind", "published").maybeSingle(),
  ]);
  if (magasin.error || categories.error || theme.error) throw new Error("Lecture de la boutique impossible");

  const storeId = magasin.data?.id ?? null;
  const vitrine: CategorieVitrine[] = (categories.data ?? [])
    .map((categorie) => ({
      id: categorie.id,
      nom: categorie.name,
      illustrationId: categorie.illustration_id,
      produits: parPosition(categorie.products).map((produit) => {
        const images = parPosition(produit.product_images);
        const principale = images.find((image) => image.is_primary) ?? images[0];
        const surcharge = produit.product_store_availability?.find((ligne) => ligne.store_id === storeId);
        return {
          id: produit.id,
          nom: produit.name,
          description: produit.description,
          prix: surcharge?.price_override_cents ?? produit.base_price_cents,
          illustrationId: produit.illustration_id,
          categorieIllustrationId: categorie.illustration_id,
          modeImage: produit.image_mode,
          photoUrl: principale ? urlMedia(principale.storage_path) : null,
          allergenes: produit.allergens,
          noteAllergenes: produit.allergen_note,
          maxParCommande: produit.max_per_order,
          enAvant: produit.is_featured,
          options: parPosition(produit.product_options).map((option) => ({
            id: option.id,
            nom: option.name,
            type: option.option_type,
            obligatoire: option.is_required,
            min: option.min_select,
            max: option.max_select,
            longueurMax: option.max_length,
            valeurs: parPosition(option.product_option_values).map((valeur) => ({
              id: valeur.id,
              libelle: valeur.label,
              supplement: valeur.price_delta_cents,
              disponible: valeur.is_available,
            })),
          })),
        };
      }),
    }))
    .filter((categorie) => categorie.produits.length > 0);

  return {
    id: donnees.id,
    slug: donnees.slug,
    nom: donnees.name,
    description: donnees.description ?? "",
    logoUrl: donnees.logo_path ? urlMedia(donnees.logo_path) : null,
    couvertureUrl: donnees.cover_path ? urlMedia(donnees.cover_path) : null,
    instagram: donnees.instagram_handle,
    telephone: donnees.phone,
    fuseau: donnees.timezone ?? "Europe/Paris",
    conditions: donnees.order_terms,
    paiementRetrait: donnees.pickup_payment_enabled ?? false,
    magasin: magasin.data
      ? {
          id: magasin.data.id,
          nom: magasin.data.name,
          adresse: magasin.data.address_line,
          codePostal: magasin.data.postal_code,
          ville: magasin.data.city,
          plages: (magasin.data.store_hours ?? [])
            .filter((plage) => plage.kind === "pickup")
            .map((plage) => ({ jour: plage.weekday, debut: plage.opens_at.slice(0, 5), fin: plage.closes_at.slice(0, 5) }))
            .sort((a, b) => a.jour - b.jour || a.debut.localeCompare(b.debut)),
        }
      : null,
    categories: vitrine,
    config: configAffichee(lireConfig(theme.data?.config).config),
  };
}

export function indexerProduits(boutique: Boutique) {
  return new Map(boutique.categories.flatMap((categorie) => categorie.produits).map((produit) => [produit.id, produit]));
}
