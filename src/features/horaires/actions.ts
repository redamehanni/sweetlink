"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { tagAdresse, tagBoutique } from "@/features/boutique/cache";
import { lireAdhesion } from "@/features/catalogue/lecture";
import { fermetureSchema, plageSchema, reglagesSchema } from "@/features/horaires/schemas";
import { jourLocal } from "@/lib/dates";
import type { EtatFormulaire } from "@/lib/formulaire";
import { erreursDeChamps } from "@/lib/formulaire";

function rafraichir(businessId: string) {
  updateTag(tagBoutique(businessId));
  revalidatePath("/app");
  revalidatePath("/app/horaires");
  revalidatePath("/onboarding/horaires");
  revalidatePath("/onboarding/activation");
}

function messageSql(error: { message: string }): string {
  const texte = error.message;
  if (texte.includes("acces_refuse") || texte.includes("row-level security")) return "Vous ne pouvez pas modifier ces horaires.";
  if (texte.includes("pickup_exceptions_closed_day")) return "Ce jour est déjà fermé.";
  if (texte.includes("horaires_requis")) return "Ajoutez au moins une plage de retrait.";
  if (texte.includes("produit_requis")) return "Mettez au moins un produit en ligne, prix confirmé, dans une catégorie visible.";
  if (texte.includes("etapes_incompletes")) return "Terminez d’abord l’étape des horaires.";
  if (texte.includes("boutique_bloquee")) return "Cette boutique ne peut pas être mise en ligne. Contactez le support.";
  return "L’enregistrement n’a pas abouti. Réessayez.";
}

async function redacteur() {
  const adhesion = await lireAdhesion();
  if (!adhesion) return { message: "Boutique introuvable." } as const;
  if (!adhesion.peutEcrire) return { message: "Vous pouvez consulter les horaires, pas les modifier." } as const;

  const magasin = await adhesion.supabase
    .from("stores")
    .select("id")
    .eq("business_id", adhesion.entreprise.id)
    .eq("is_active", true)
    .order("position")
    .limit(1)
    .maybeSingle();
  if (!magasin.data) return { message: "Établissement introuvable." } as const;
  return { adhesion, storeId: magasin.data.id } as const;
}

function identifiant(valeur: FormDataEntryValue | null): string | null {
  const texte = String(valeur ?? "");
  return z.uuid().safeParse(texte).success ? texte : null;
}

export async function enregistrerReglages(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const reprises = Object.fromEntries(["duree", "capacite", "delai", "horizon"].map((champ) => [champ, String(formData.get(champ) ?? "")]));
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message, valeurs: reprises };

  const saisie = reglagesSchema.safeParse({
    duree: formData.get("duree"),
    capacite: formData.get("capacite") ?? "",
    delai: formData.get("delai"),
    horizon: formData.get("horizon"),
  });
  if (!saisie.success) {
    return { statut: "erreur", message: "Vérifiez les réglages.", erreurs: erreursDeChamps(saisie.error), valeurs: reprises };
  }

  const { error } = await acces.adhesion.supabase
    .from("stores")
    .update({
      slot_duration_min: saisie.data.duree,
      slot_capacity: saisie.data.capacite,
      lead_time_min: saisie.data.delai,
      max_days_ahead: saisie.data.horizon,
    })
    .eq("id", acces.storeId)
    .eq("business_id", acces.adhesion.entreprise.id);
  if (error) return { statut: "erreur", message: messageSql(error), valeurs: reprises };
  rafraichir(acces.adhesion.entreprise.id);
  return { statut: "succes", message: "Réglages enregistrés." };
}

export async function ajouterPlage(etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const reprises = { debut: String(formData.get("debut") ?? ""), fin: String(formData.get("fin") ?? "") };
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message, valeurs: reprises };

  const saisie = plageSchema.safeParse({
    jours: formData.getAll("jours").map(String),
    debut: formData.get("debut"),
    fin: formData.get("fin"),
  });
  if (!saisie.success) {
    return { statut: "erreur", message: "Vérifiez la plage.", erreurs: erreursDeChamps(saisie.error), valeurs: reprises };
  }

  const { supabase, entreprise } = acces.adhesion;
  const existantes = await supabase
    .from("store_hours")
    .select("weekday, opens_at, closes_at")
    .eq("store_id", acces.storeId)
    .eq("business_id", entreprise.id)
    .eq("kind", "pickup")
    .in("weekday", saisie.data.jours);
  if (existantes.error) return { statut: "erreur", message: messageSql(existantes.error), valeurs: reprises };

  const { debut, fin } = saisie.data;
  const chevauche = (existantes.data ?? []).some(
    (plage) => plage.opens_at.slice(0, 5) < fin && plage.closes_at.slice(0, 5) > debut,
  );
  if (chevauche) {
    return { statut: "erreur", message: "Cette plage chevauche une plage déjà enregistrée.", valeurs: reprises };
  }

  const { error } = await supabase.from("store_hours").insert(
    saisie.data.jours.map((weekday) => ({
      business_id: entreprise.id,
      store_id: acces.storeId,
      weekday,
      kind: "pickup" as const,
      opens_at: debut,
      closes_at: fin,
    })),
  );
  if (error) return { statut: "erreur", message: messageSql(error), valeurs: reprises };
  rafraichir(entreprise.id);
  return { statut: "succes", message: "Plage ajoutée.", essai: (etat.essai ?? 0) + 1 };
}

export async function supprimerPlage(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message };
  const id = identifiant(formData.get("id"));
  if (!id) return { statut: "erreur", message: "Plage introuvable." };

  const { error } = await acces.adhesion.supabase
    .from("store_hours")
    .delete()
    .eq("id", id)
    .eq("business_id", acces.adhesion.entreprise.id);
  if (error) return { statut: "erreur", message: messageSql(error) };
  rafraichir(acces.adhesion.entreprise.id);
  return { statut: "succes", message: "Plage retirée." };
}

export async function ajouterFermeture(etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const reprises = { date: String(formData.get("date") ?? ""), motif: String(formData.get("motif") ?? "") };
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message, valeurs: reprises };

  const saisie = fermetureSchema.safeParse({ date: formData.get("date"), motif: formData.get("motif") ?? "" });
  if (!saisie.success) {
    return { statut: "erreur", message: "Vérifiez la fermeture.", erreurs: erreursDeChamps(saisie.error), valeurs: reprises };
  }
  if (saisie.data.date < jourLocal(new Date())) {
    return { statut: "erreur", message: "Choisissez une date à venir.", erreurs: { date: "Date passée." }, valeurs: reprises };
  }

  const { supabase, entreprise } = acces.adhesion;
  await supabase
    .from("pickup_exceptions")
    .delete()
    .eq("store_id", acces.storeId)
    .eq("business_id", entreprise.id)
    .eq("date", saisie.data.date)
    .eq("kind", "custom_hours");
  const { error } = await supabase.from("pickup_exceptions").insert({
    business_id: entreprise.id,
    store_id: acces.storeId,
    date: saisie.data.date,
    kind: "closed",
    reason: saisie.data.motif || null,
  });
  if (error) return { statut: "erreur", message: messageSql(error), valeurs: reprises };
  rafraichir(entreprise.id);
  return { statut: "succes", message: "Fermeture enregistrée. Aucun retrait ne sera proposé ce jour-là.", essai: (etat.essai ?? 0) + 1 };
}

export async function supprimerFermeture(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const acces = await redacteur();
  if ("message" in acces) return { statut: "erreur", message: acces.message };
  const id = identifiant(formData.get("id"));
  if (!id) return { statut: "erreur", message: "Fermeture introuvable." };

  const { error } = await acces.adhesion.supabase
    .from("pickup_exceptions")
    .delete()
    .eq("id", id)
    .eq("business_id", acces.adhesion.entreprise.id);
  if (error) return { statut: "erreur", message: messageSql(error) };
  rafraichir(acces.adhesion.entreprise.id);
  return { statut: "succes", message: "Fermeture retirée." };
}

export async function terminerEtapeHoraires(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  void formData;
  const adhesion = await lireAdhesion();
  if (!adhesion?.estProprietaire) return { statut: "erreur", message: "Seul le propriétaire peut terminer cette étape." };

  const { error } = await adhesion.supabase.rpc("terminer_etape_horaires", { p_business: adhesion.entreprise.id });
  if (error) return { statut: "erreur", message: messageSql(error) };
  rafraichir(adhesion.entreprise.id);
  redirect("/onboarding/activation");
}

export async function publierBoutique(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  void formData;
  const adhesion = await lireAdhesion();
  if (!adhesion?.estProprietaire) return { statut: "erreur", message: "Seul le propriétaire peut mettre la boutique en ligne." };

  const { data, error } = await adhesion.supabase.rpc("publier_boutique", { p_business: adhesion.entreprise.id });
  if (error) return { statut: "erreur", message: messageSql(error) };
  updateTag(tagAdresse(data ?? adhesion.entreprise.slug));
  rafraichir(adhesion.entreprise.id);
  redirect("/app");
}
