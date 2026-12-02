"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { tagBoutique } from "@/features/boutique/cache";
import { lireAdhesion } from "@/features/catalogue/lecture";
import { extensionImage, imageRecevable } from "@/features/catalogue/images";
import { lirePrixCentimes } from "@/features/catalogue/prix";
import { categorieSchema, nouveauProduitSchema, optionSchema, produitSchema, valeurSchema } from "@/features/catalogue/schemas";
import type { EtatFormulaire } from "@/lib/formulaire";
import { erreursDeChamps } from "@/lib/formulaire";

function rafraichir(businessId: string, produitId?: string) {
  updateTag(tagBoutique(businessId));
  revalidatePath("/app");
  revalidatePath("/app/catalogue");
  revalidatePath("/onboarding/catalogue");
  if (produitId) revalidatePath(`/app/catalogue/${produitId}`);
}

function messageSql(error: { message: string }): string {
  const texte = error.message;
  if (texte.includes("acces_refuse") || texte.includes("row-level security")) {
    return "Vous ne pouvez pas modifier ce catalogue.";
  }
  if (texte.includes("products_review")) {
    return "Confirmez le prix avant de mettre le produit en ligne.";
  }
  if (texte.includes("product_images_chemin") || texte.includes("businesses_logo_chemin")) {
    return "Ce fichier n'appartient pas à cette boutique.";
  }
  return "L'enregistrement n'a pas abouti. Réessayez.";
}

async function redacteur() {
  const adhesion = await lireAdhesion();
  if (!adhesion) return { message: "Boutique introuvable." } as const;
  if (!adhesion.peutEcrire) return { message: "Vous pouvez consulter le catalogue, pas le modifier." } as const;
  return { adhesion } as const;
}

function identifiant(valeur: FormDataEntryValue | null): string | null {
  const texte = String(valeur ?? "");
  return z.uuid().safeParse(texte).success ? texte : null;
}

function valeursTexte(formData: FormData, champs: string[]): Record<string, string> {
  return Object.fromEntries(champs.map((champ) => [champ, String(formData.get(champ) ?? "")]));
}

export async function importerCatalogue(etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  void etat;
  void formData;
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message };

  const { data, error } = await acces.adhesion.supabase.rpc("import_catalog_template", {
    p_business: acces.adhesion.entreprise.id,
  });
  if (error) return { statut: "erreur", message: messageSql(error) };

  rafraichir(acces.adhesion.entreprise.id);
  const ajoutes = data?.[0]?.produits_ajoutes ?? 0;
  return {
    statut: "succes",
    message:
      ajoutes > 0
        ? `${ajoutes} produits ajoutés en brouillon. Chaque prix d'exemple doit être confirmé avant la mise en ligne.`
        : "Le catalogue d'exemple est déjà dans votre boutique.",
  };
}

export async function terminerEtapeCatalogue(etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  void etat;
  void formData;
  const adhesion = await lireAdhesion();
  if (!adhesion?.estProprietaire) return { statut: "erreur", message: "Seul le propriétaire peut terminer cette étape." };

  const { error } = await adhesion.supabase.rpc("avancer_onboarding", { p_business: adhesion.entreprise.id });
  if (error) return { statut: "erreur", message: messageSql(error) };
  rafraichir(adhesion.entreprise.id);
  redirect("/onboarding/horaires");
}

export async function creerCategorie(etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  const reprises = valeursTexte(formData, ["nom", "sorte", "illustration"]);
  if ("message" in acces) return { statut: "erreur", message: acces.message, valeurs: reprises, essai: (etat.essai ?? 0) + 1 };

  const saisie = categorieSchema.safeParse({
    nom: formData.get("nom"),
    sorte: formData.get("sorte"),
    illustration: formData.get("illustration") ?? "",
    visible: formData.get("visible") === "on",
  });
  if (!saisie.success) {
    return { statut: "erreur", message: "Vérifiez la catégorie.", erreurs: erreursDeChamps(saisie.error), valeurs: reprises };
  }

  const { supabase, entreprise } = acces.adhesion;
  const derniere = await supabase
    .from("product_categories")
    .select("position")
    .eq("business_id", entreprise.id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("product_categories").insert({
    business_id: entreprise.id,
    name: saisie.data.nom,
    kind: saisie.data.sorte,
    illustration_id: saisie.data.illustration || null,
    is_visible: saisie.data.visible,
    position: (derniere.data?.position ?? 0) + 10,
  });
  if (error) return { statut: "erreur", message: messageSql(error), valeurs: reprises };
  rafraichir(entreprise.id);
  return { statut: "succes", message: "Catégorie ajoutée." };
}

export async function supprimerCategorie(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message };
  const id = identifiant(formData.get("id"));
  if (!id) return { statut: "erreur", message: "Catégorie introuvable." };

  const { supabase, entreprise } = acces.adhesion;
  const occupee = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("business_id", entreprise.id)
    .eq("category_id", id);
  if ((occupee.count ?? 0) > 0) {
    return { statut: "erreur", message: "Retirez d'abord les produits de cette catégorie." };
  }

  const { error } = await supabase.from("product_categories").delete().eq("id", id).eq("business_id", entreprise.id);
  if (error) return { statut: "erreur", message: messageSql(error) };
  rafraichir(entreprise.id);
  return { statut: "succes", message: "Catégorie retirée." };
}

export async function creerProduit(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  const reprises = valeursTexte(formData, ["nom", "prix", "categorieId"]);
  if ("message" in acces) return { statut: "erreur", message: acces.message, valeurs: reprises };

  const saisie = nouveauProduitSchema.safeParse({
    nom: formData.get("nom"),
    prix: formData.get("prix"),
    categorieId: formData.get("categorieId"),
  });
  if (!saisie.success) {
    return { statut: "erreur", message: "Vérifiez le produit.", erreurs: erreursDeChamps(saisie.error), valeurs: reprises };
  }

  const prix = lirePrixCentimes(saisie.data.prix);
  if (prix === null) return { statut: "erreur", message: "Prix invalide.", valeurs: reprises };

  const { supabase, entreprise } = acces.adhesion;
  const categorie = await supabase
    .from("product_categories")
    .select("id")
    .eq("id", saisie.data.categorieId)
    .eq("business_id", entreprise.id)
    .maybeSingle();
  if (!categorie.data) return { statut: "erreur", message: "Catégorie introuvable.", valeurs: reprises };

  const derniere = await supabase
    .from("products")
    .select("position")
    .eq("business_id", entreprise.id)
    .eq("category_id", saisie.data.categorieId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("products")
    .insert({
      business_id: entreprise.id,
      category_id: saisie.data.categorieId,
      name: saisie.data.nom,
      base_price_cents: prix,
      position: (derniere.data?.position ?? 0) + 10,
      needs_review: false,
      status: "draft",
    })
    .select("id")
    .single();
  if (error || !data) return { statut: "erreur", message: error ? messageSql(error) : "Création impossible.", valeurs: reprises };
  rafraichir(entreprise.id, data.id);
  redirect(`/app/catalogue/${data.id}`);
}

export async function enregistrerProduit(etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  const champs = ["nom", "description", "prix", "categorieId", "statut", "illustration", "modeImage", "note", "maxParCommande", "quotaJour"];
  const reprises = valeursTexte(formData, champs);
  if ("message" in acces) return { statut: "erreur", message: acces.message, valeurs: reprises };

  const id = identifiant(formData.get("id"));
  if (!id) return { statut: "erreur", message: "Produit introuvable." };

  const saisie = produitSchema.safeParse({
    nom: formData.get("nom"),
    description: formData.get("description") ?? "",
    prix: formData.get("prix"),
    categorieId: formData.get("categorieId"),
    statut: formData.get("statut"),
    illustration: formData.get("illustration") ?? "",
    modeImage: formData.get("modeImage"),
    allergenes: formData.getAll("allergenes").map(String),
    note: formData.get("note") ?? "",
    maxParCommande: formData.get("maxParCommande") ?? "",
    quotaJour: formData.get("quotaJour") ?? "",
    misEnAvant: formData.get("misEnAvant") === "on",
    confirmerPrix: formData.get("confirmerPrix") === "on",
  });
  if (!saisie.success) {
    return { statut: "erreur", message: "Vérifiez le produit.", erreurs: erreursDeChamps(saisie.error), valeurs: reprises };
  }

  const { supabase, entreprise } = acces.adhesion;
  const actuel = await supabase
    .from("products")
    .select("needs_review")
    .eq("id", id)
    .eq("business_id", entreprise.id)
    .maybeSingle();
  if (!actuel.data) return { statut: "erreur", message: "Produit introuvable." };

  const prix = lirePrixCentimes(saisie.data.prix);
  if (prix === null) return { statut: "erreur", message: "Prix invalide.", valeurs: reprises };
  const aRevoir = actuel.data.needs_review && !saisie.data.confirmerPrix;
  if (saisie.data.statut === "active" && aRevoir) {
    return {
      statut: "erreur",
      message: "Confirmez le prix avant de mettre le produit en ligne. Le prix d'exemple n'est pas le vôtre.",
      valeurs: reprises,
    };
  }

  const { error } = await supabase
    .from("products")
    .update({
      name: saisie.data.nom,
      description: saisie.data.description,
      base_price_cents: prix,
      category_id: saisie.data.categorieId,
      status: saisie.data.statut,
      illustration_id: saisie.data.illustration || null,
      image_mode: saisie.data.modeImage,
      allergens: saisie.data.allergenes,
      allergen_note: saisie.data.note || null,
      max_per_order: saisie.data.maxParCommande ? Number(saisie.data.maxParCommande) : null,
      is_featured: saisie.data.misEnAvant,
      needs_review: aRevoir,
    })
    .eq("id", id)
    .eq("business_id", entreprise.id);
  if (error) return { statut: "erreur", message: messageSql(error), valeurs: reprises };

  const magasin = await supabase
    .from("stores")
    .select("id")
    .eq("business_id", entreprise.id)
    .eq("is_active", true)
    .order("position")
    .limit(1)
    .maybeSingle();
  if (magasin.data) {
    const quota = await supabase.from("product_store_availability").upsert(
      {
        product_id: id,
        store_id: magasin.data.id,
        business_id: entreprise.id,
        daily_quota: saisie.data.quotaJour ? Number(saisie.data.quotaJour) : null,
      },
      { onConflict: "product_id,store_id" },
    );
    if (quota.error) return { statut: "erreur", message: messageSql(quota.error), valeurs: reprises };
  }

  rafraichir(entreprise.id, id);
  return { statut: "succes", message: aRevoir ? "Enregistré. Le prix reste à confirmer." : "Produit enregistré." };
}

export async function supprimerProduit(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message };
  const id = identifiant(formData.get("id"));
  if (!id) return { statut: "erreur", message: "Produit introuvable." };

  const { supabase, entreprise } = acces.adhesion;
  const produit = await supabase
    .from("products")
    .select("status, product_images (storage_path)")
    .eq("id", id)
    .eq("business_id", entreprise.id)
    .maybeSingle();
  if (!produit.data) return { statut: "erreur", message: "Produit introuvable." };
  if (produit.data.status === "active") {
    return { statut: "erreur", message: "Masquez ou archivez le produit avant de le supprimer." };
  }

  const { error } = await supabase.from("products").delete().eq("id", id).eq("business_id", entreprise.id);
  if (error) return { statut: "erreur", message: messageSql(error) };

  const chemins = (produit.data.product_images ?? []).map((image) => image.storage_path);
  if (chemins.length > 0) await supabase.storage.from("business-media").remove(chemins);
  rafraichir(entreprise.id);
  redirect("/app/catalogue");
}

export async function deplacerElement(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message };
  const id = identifiant(formData.get("id"));
  const sens = formData.get("sens");
  const cible = formData.get("cible");
  if (!id || (sens !== "monter" && sens !== "descendre")) return { statut: "erreur", message: "Déplacement impossible." };

  const { supabase, entreprise } = acces.adhesion;
  const lignes =
    cible === "categorie"
      ? await supabase.from("product_categories").select("id, position").eq("business_id", entreprise.id).order("position")
      : await supabase
          .from("products")
          .select("id, position")
          .eq("business_id", entreprise.id)
          .eq("category_id", identifiant(formData.get("categorieId")) ?? "")
          .order("position");
  if (lignes.error || !lignes.data) return { statut: "erreur", message: "Déplacement impossible." };

  const index = lignes.data.findIndex((ligne) => ligne.id === id);
  const voisin = index + (sens === "monter" ? -1 : 1);
  if (index < 0 || voisin < 0 || voisin >= lignes.data.length) return { statut: "succes" };

  const ordre = [...lignes.data];
  const [element] = ordre.splice(index, 1);
  if (!element) return { statut: "succes" };
  ordre.splice(voisin, 0, element);

  const table = cible === "categorie" ? "product_categories" : "products";
  for (let position = 0; position < ordre.length; position += 1) {
    const { error } = await supabase
      .from(table)
      .update({ position: (position + 1) * 10 })
      .eq("id", ordre[position].id)
      .eq("business_id", entreprise.id);
    if (error) return { statut: "erreur", message: messageSql(error) };
  }
  rafraichir(entreprise.id);
  return { statut: "succes" };
}

async function lireOctets(formData: FormData, champ: string) {
  const fichier = formData.get(champ);
  if (!(fichier instanceof File) || fichier.size === 0) return { message: "Choisissez une image." } as const;
  const octets = new Uint8Array(await fichier.arrayBuffer());
  const type = imageRecevable(octets);
  if (!type) return { message: "Utilisez une image JPEG, PNG ou WebP de 5 Mo maximum." } as const;
  return { octets, type } as const;
}

export async function televerserPhoto(etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message, essai: (etat.essai ?? 0) + 1 };
  const produitId = identifiant(formData.get("produitId"));
  if (!produitId) return { statut: "erreur", message: "Produit introuvable." };

  const fichier = await lireOctets(formData, "photo");
  if ("message" in fichier) return { statut: "erreur", message: fichier.message };

  const { supabase, entreprise } = acces.adhesion;
  const produit = await supabase.from("products").select("name").eq("id", produitId).eq("business_id", entreprise.id).maybeSingle();
  if (!produit.data) return { statut: "erreur", message: "Produit introuvable." };

  const existantes = await supabase
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", produitId)
    .eq("business_id", entreprise.id);
  const chemin = `businesses/${entreprise.id}/produits/${produitId}/${crypto.randomUUID()}.${extensionImage(fichier.type)}`;
  const envoi = await supabase.storage.from("business-media").upload(chemin, fichier.octets, {
    contentType: fichier.type,
    upsert: false,
  });
  if (envoi.error) return { statut: "erreur", message: "L'image n'a pas pu être enregistrée.", essai: (etat.essai ?? 0) + 1 };

  const { error } = await supabase.from("product_images").insert({
    business_id: entreprise.id,
    product_id: produitId,
    storage_path: chemin,
    alt: produit.data.name,
    is_primary: (existantes.count ?? 0) === 0,
    position: (existantes.count ?? 0) + 1,
  });
  if (error) {
    await supabase.storage.from("business-media").remove([chemin]);
    return { statut: "erreur", message: messageSql(error) };
  }
  rafraichir(entreprise.id, produitId);
  return { statut: "succes", message: "Photo ajoutée.", essai: (etat.essai ?? 0) + 1 };
}

export async function choisirPhotoPrincipale(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message };
  const imageId = identifiant(formData.get("imageId"));
  const produitId = identifiant(formData.get("produitId"));
  if (!imageId || !produitId) return { statut: "erreur", message: "Photo introuvable." };

  const { error } = await acces.adhesion.supabase.rpc("definir_image_principale", { p_image: imageId });
  if (error) return { statut: "erreur", message: messageSql(error) };
  rafraichir(acces.adhesion.entreprise.id, produitId);
  return { statut: "succes", message: "Photo principale mise à jour." };
}

export async function supprimerPhoto(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message };
  const imageId = identifiant(formData.get("imageId"));
  const produitId = identifiant(formData.get("produitId"));
  if (!imageId || !produitId) return { statut: "erreur", message: "Photo introuvable." };

  const { supabase, entreprise } = acces.adhesion;
  const image = await supabase
    .from("product_images")
    .select("storage_path, is_primary")
    .eq("id", imageId)
    .eq("product_id", produitId)
    .eq("business_id", entreprise.id)
    .maybeSingle();
  if (!image.data) return { statut: "erreur", message: "Photo introuvable." };

  const { error } = await supabase.from("product_images").delete().eq("id", imageId).eq("business_id", entreprise.id);
  if (error) return { statut: "erreur", message: messageSql(error) };
  await supabase.storage.from("business-media").remove([image.data.storage_path]);

  if (image.data.is_primary) {
    const suivante = await supabase
      .from("product_images")
      .select("id")
      .eq("product_id", produitId)
      .eq("business_id", entreprise.id)
      .order("position")
      .limit(1)
      .maybeSingle();
    if (suivante.data) await supabase.rpc("definir_image_principale", { p_image: suivante.data.id });
  }
  rafraichir(entreprise.id, produitId);
  return { statut: "succes", message: "Photo retirée." };
}

export async function televerserLogo(etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message };
  if (!acces.adhesion.estProprietaire) return { statut: "erreur", message: "Seul le propriétaire peut changer le logo." };

  const fichier = await lireOctets(formData, "logo");
  if ("message" in fichier) return { statut: "erreur", message: fichier.message };

  const { supabase, entreprise } = acces.adhesion;
  const chemin = `businesses/${entreprise.id}/logo/${crypto.randomUUID()}.${extensionImage(fichier.type)}`;
  const envoi = await supabase.storage.from("business-media").upload(chemin, fichier.octets, {
    contentType: fichier.type,
    upsert: false,
  });
  if (envoi.error) return { statut: "erreur", message: "Le logo n'a pas pu être enregistré.", essai: (etat.essai ?? 0) + 1 };

  const { error } = await supabase.from("businesses").update({ logo_path: chemin }).eq("id", entreprise.id);
  if (error) {
    await supabase.storage.from("business-media").remove([chemin]);
    return { statut: "erreur", message: messageSql(error) };
  }
  if (entreprise.logo_path && entreprise.logo_path !== chemin) {
    await supabase.storage.from("business-media").remove([entreprise.logo_path]);
  }
  rafraichir(entreprise.id);
  return { statut: "succes", message: "Logo enregistré.", essai: (etat.essai ?? 0) + 1 };
}

export async function creerOption(etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  const reprises = valeursTexte(formData, ["nom", "type", "longueur"]);
  if ("message" in acces) return { statut: "erreur", message: acces.message, valeurs: reprises };
  const produitId = identifiant(formData.get("produitId"));
  if (!produitId) return { statut: "erreur", message: "Produit introuvable." };

  const saisie = optionSchema.safeParse({
    nom: formData.get("nom"),
    type: formData.get("type"),
    obligatoire: formData.get("obligatoire") === "on",
    longueur: formData.get("longueur") ?? "",
  });
  if (!saisie.success) {
    return { statut: "erreur", message: "Vérifiez le choix.", erreurs: erreursDeChamps(saisie.error), valeurs: reprises };
  }

  const { supabase, entreprise } = acces.adhesion;
  const produit = await supabase.from("products").select("id").eq("id", produitId).eq("business_id", entreprise.id).maybeSingle();
  if (!produit.data) return { statut: "erreur", message: "Produit introuvable.", valeurs: reprises };

  const derniere = await supabase
    .from("product_options")
    .select("position")
    .eq("product_id", produitId)
    .eq("business_id", entreprise.id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("product_options").insert({
    business_id: entreprise.id,
    product_id: produitId,
    name: saisie.data.nom,
    option_type: saisie.data.type,
    is_required: saisie.data.obligatoire,
    max_length: saisie.data.type === "text" ? Number(saisie.data.longueur) : null,
    position: (derniere.data?.position ?? 0) + 10,
  });
  if (error) return { statut: "erreur", message: messageSql(error), valeurs: reprises };
  rafraichir(entreprise.id, produitId);
  return { statut: "succes", message: "Choix ajouté." };
}

export async function supprimerOption(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message };
  const id = identifiant(formData.get("id"));
  const produitId = identifiant(formData.get("produitId"));
  if (!id || !produitId) return { statut: "erreur", message: "Choix introuvable." };

  const { error } = await acces.adhesion.supabase
    .from("product_options")
    .delete()
    .eq("id", id)
    .eq("product_id", produitId)
    .eq("business_id", acces.adhesion.entreprise.id);
  if (error) return { statut: "erreur", message: messageSql(error) };
  rafraichir(acces.adhesion.entreprise.id, produitId);
  return { statut: "succes", message: "Choix retiré." };
}

export async function ajouterValeur(etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  const reprises = valeursTexte(formData, ["libelle", "supplement"]);
  if ("message" in acces) return { statut: "erreur", message: acces.message, valeurs: reprises };
  const optionId = identifiant(formData.get("optionId"));
  const produitId = identifiant(formData.get("produitId"));
  if (!optionId || !produitId) return { statut: "erreur", message: "Choix introuvable." };

  const saisie = valeurSchema.safeParse({ libelle: formData.get("libelle"), supplement: formData.get("supplement") ?? "" });
  if (!saisie.success) {
    return { statut: "erreur", message: "Vérifiez la valeur.", erreurs: erreursDeChamps(saisie.error), valeurs: reprises };
  }

  const { supabase, entreprise } = acces.adhesion;
  const option = await supabase
    .from("product_options")
    .select("id, option_type")
    .eq("id", optionId)
    .eq("product_id", produitId)
    .eq("business_id", entreprise.id)
    .maybeSingle();
  if (!option.data) return { statut: "erreur", message: "Choix introuvable." };
  if (option.data.option_type === "text") {
    return { statut: "erreur", message: "Un texte libre n'a pas de valeur à ajouter." };
  }

  const supplement = saisie.data.supplement === "" ? 0 : lirePrixCentimes(saisie.data.supplement);
  if (supplement === null) return { statut: "erreur", message: "Supplément invalide.", valeurs: reprises };

  const derniere = await supabase
    .from("product_option_values")
    .select("position")
    .eq("option_id", optionId)
    .eq("business_id", entreprise.id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("product_option_values").insert({
    business_id: entreprise.id,
    option_id: optionId,
    label: saisie.data.libelle,
    price_delta_cents: supplement,
    position: (derniere.data?.position ?? 0) + 10,
  });
  if (error) return { statut: "erreur", message: messageSql(error), valeurs: reprises };
  rafraichir(entreprise.id, produitId);
  return { statut: "succes", message: "Valeur ajoutée." };
}

export async function supprimerValeur(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message };
  const id = identifiant(formData.get("id"));
  const produitId = identifiant(formData.get("produitId"));
  if (!id || !produitId) return { statut: "erreur", message: "Valeur introuvable." };

  const { error } = await acces.adhesion.supabase
    .from("product_option_values")
    .delete()
    .eq("id", id)
    .eq("business_id", acces.adhesion.entreprise.id);
  if (error) return { statut: "erreur", message: messageSql(error) };
  rafraichir(acces.adhesion.entreprise.id, produitId);
  return { statut: "succes", message: "Valeur retirée." };
}
