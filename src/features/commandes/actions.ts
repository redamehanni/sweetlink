"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { lireContexte } from "@/features/commandes/lecture";
import { transitionAutorisee, type StatutCommande } from "@/features/commandes/statuts";

const saisie = z.object({
  commande: z.uuid(),
  vers: z.enum(["confirmed", "preparing", "ready", "picked_up", "cancelled"]),
  note: z.string().trim().max(240).optional(),
});

export async function changerStatut(formData: FormData) {
  const contexte = await lireContexte();
  if (!contexte) redirect("/connexion");

  const valeurs = saisie.safeParse({
    commande: formData.get("commande"),
    vers: formData.get("vers"),
    note: String(formData.get("note") ?? ""),
  });
  if (!valeurs.success) redirect("/app/commandes");

  const { data, error } = await contexte.supabase
    .from("orders")
    .select("id, status")
    .eq("id", valeurs.data.commande)
    .eq("business_id", contexte.entreprise.id)
    .maybeSingle();
  if (error || !data) redirect("/app/commandes");
  if (!transitionAutorisee(data.status, valeurs.data.vers as StatutCommande)) {
    redirect(`/app/commandes/${data.id}?erreur=transition`);
  }

  const resultat = await contexte.supabase.rpc("transition_order_status", {
    target_order: data.id,
    to_status: valeurs.data.vers,
    note: valeurs.data.note || undefined,
    actor: "merchant",
  });
  if (resultat.error) redirect(`/app/commandes/${data.id}?erreur=transition`);

  revalidatePath("/app");
  revalidatePath("/app/commandes");
  revalidatePath(`/app/commandes/${data.id}`);
  redirect(`/app/commandes/${data.id}`);
}

export async function marquerAbsent(formData: FormData) {
  const contexte = await lireContexte();
  if (!contexte) redirect("/connexion");

  const commande = z.uuid().safeParse(formData.get("commande"));
  if (!commande.success) redirect("/app/commandes");

  const resultat = await contexte.supabase.rpc("marquer_absent", { p_order: commande.data });
  if (resultat.error) redirect(`/app/commandes/${commande.data}?erreur=absence`);

  revalidatePath("/app");
  revalidatePath("/app/commandes");
  revalidatePath(`/app/commandes/${commande.data}`);
  redirect(`/app/commandes/${commande.data}`);
}
