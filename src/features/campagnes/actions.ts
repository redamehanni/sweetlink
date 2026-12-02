"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { calculerFenetres, MESSAGES_FENETRE } from "@/features/campagnes/intentions";
import { lireProduitsOffre } from "@/features/campagnes/lecture";
import { messageCampagne } from "@/features/campagnes/messages";
import { campagneSchema, prixArticle } from "@/features/campagnes/schemas";
import { lireContexte } from "@/features/commandes/lecture";
import { slugifier } from "@/features/identite/normalisation";
import type { EtatFormulaire } from "@/lib/formulaire";
import { erreursDeChamps } from "@/lib/formulaire";

const CHAMPS = [
  "id",
  "intention",
  "nom",
  "description",
  "jour",
  "jourFin",
  "heureDebut",
  "heureFin",
  "limite",
  "reduction",
  "articles",
] as const;

function rafraichir(id?: string) {
  revalidatePath("/app/campagnes");
  if (id) revalidatePath(`/app/campagnes/${id}`);
}

function suffixe(): string {
  return crypto.getRandomValues(new Uint32Array(1))[0]!.toString(36).slice(0, 4);
}

export async function enregistrerCampagne(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const lecture = await lireProduitsOffre();
  if (!lecture) return { statut: "erreur", message: "Boutique introuvable." };
  if (!lecture.peutEcrire) return { statut: "erreur", message: messageCampagne("acces_refuse") };
  if (!lecture.magasinId) return { statut: "erreur", message: "Ajoutez d’abord un établissement." };

  const saisie = campagneSchema.safeParse(Object.fromEntries(CHAMPS.map((champ) => [champ, String(formData.get(champ) ?? "")])));
  if (!saisie.success) {
    const erreurs = erreursDeChamps(saisie.error);
    return { statut: "erreur", message: Object.values(erreurs)[0] ?? "Vérifiez le formulaire.", erreurs };
  }
  const campagne = saisie.data;

  if (campagne.intention === "first_buyers" && campagne.limite === null) {
    return {
      statut: "erreur",
      message: messageCampagne("campagne_invalide", "limite"),
      erreurs: { limite: "Indiquez le nombre de commandes." },
    };
  }

  const fenetres = calculerFenetres(campagne.intention, campagne, new Date(), lecture.fuseau);
  if (!fenetres.ok) {
    return { statut: "erreur", message: MESSAGES_FENETRE[fenetres.erreur], erreurs: { fenetre: MESSAGES_FENETRE[fenetres.erreur] } };
  }

  const prixHabituels = new Map(lecture.produits.map((produit) => [produit.id, produit]));
  const articles = [];
  for (const article of campagne.articles) {
    const produit = prixHabituels.get(article.produit);
    if (!produit) return { statut: "erreur", message: messageCampagne("campagne_invalide", "produit") };
    const prix = prixArticle(article.prix, produit.prix, campagne.reduction);
    if (prix === null) {
      return { statut: "erreur", message: `Le prix de l’offre de ${produit.nom} n’est pas lisible.`, erreurs: { articles: produit.id } };
    }
    if (prix >= produit.prix) {
      return { statut: "erreur", message: messageCampagne("campagne_invalide", `prix:${produit.nom}`), erreurs: { articles: produit.id } };
    }
    if (campagne.intention === "unsold" && article.quantite === null) {
      return { statut: "erreur", message: messageCampagne("campagne_invalide", `quantite:${produit.nom}`), erreurs: { articles: produit.id } };
    }
    articles.push({
      produit: article.produit,
      prix,
      quantite_max: article.quantite,
      max_par_commande: article.maxParCommande,
    });
  }

  const { supabase, entreprise } = lecture;
  let slug = `${slugifier(campagne.nom) || "offre"}-${suffixe()}`;
  if (campagne.id) {
    const existante = await supabase.from("campaigns").select("slug").eq("id", campagne.id).maybeSingle();
    if (existante.data) slug = existante.data.slug;
  }

  const { data: id, error } = await supabase.rpc("enregistrer_campagne", {
    p: {
      ...(campagne.id ? { id: campagne.id } : {}),
      business_id: entreprise.id,
      store_id: lecture.magasinId,
      intent: campagne.intention,
      nom: campagne.nom,
      slug,
      description: campagne.description,
      debut: fenetres.fenetres.debut.toISOString(),
      fin: fenetres.fenetres.fin.toISOString(),
      retrait_debut: fenetres.fenetres.retraitDebut.toISOString(),
      retrait_fin: fenetres.fenetres.retraitFin.toISOString(),
      limite_commandes: campagne.intention === "first_buyers" ? campagne.limite : null,
      articles,
    },
  });
  if (error || !id) return { statut: "erreur", message: messageCampagne(error?.message ?? "", error?.details) };

  rafraichir(id);
  if (formData.get("publier") === "1") {
    const publication = await supabase.rpc("publier_campagne", { p_campaign: id });
    if (publication.error) {
      redirect(`/app/campagnes/${id}?erreur=${encodeURIComponent(publication.error.message)}&detail=${encodeURIComponent(publication.error.details ?? "")}`);
    }
    redirect(`/app/campagnes/${id}?publiee=1`);
  }
  redirect(`/app/campagnes/${id}`);
}

async function agir(formData: FormData, fonction: "publier_campagne" | "cloturer_campagne" | "archiver_campagne") {
  const id = String(formData.get("campagne") ?? "");
  if (!z.uuid().safeParse(id).success) redirect("/app/campagnes");
  const contexte = await lireContexte();
  if (!contexte) redirect("/onboarding");

  const { data, error } = await contexte.supabase.rpc(fonction, { p_campaign: id });
  rafraichir(id);
  if (error) {
    redirect(`/app/campagnes/${id}?erreur=${encodeURIComponent(error.message)}&detail=${encodeURIComponent(error.details ?? "")}`);
  }
  return data;
}

export async function publierCampagne(formData: FormData) {
  const id = String(formData.get("campagne") ?? "");
  await agir(formData, "publier_campagne");
  redirect(`/app/campagnes/${id}?publiee=1`);
}

export async function cloturerCampagne(formData: FormData) {
  const id = String(formData.get("campagne") ?? "");
  await agir(formData, "cloturer_campagne");
  redirect(`/app/campagnes/${id}`);
}

export async function archiverCampagne(formData: FormData) {
  await agir(formData, "archiver_campagne");
  redirect("/app/campagnes");
}
