import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { creerClientServeur } from "@/lib/supabase/server";

export type Utilisateur = {
  id: string;
  email: string;
  emailConfirme: boolean;
};

// getUser() valide le jeton auprès du serveur d'authentification à chaque requête.
// connection() : la session ne fait jamais partie d'un pré-rendu, même avec les cookies disponibles.
export const lireUtilisateur = cache(async (): Promise<Utilisateur | null> => {
  await connection();
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) return null;
  return {
    id: data.user.id,
    email: data.user.email,
    emailConfirme: Boolean(data.user.email_confirmed_at),
  };
});

export async function exigerUtilisateur(): Promise<Utilisateur> {
  const utilisateur = await lireUtilisateur();
  if (!utilisateur) redirect("/connexion");
  return utilisateur;
}

// Empêche une redirection ouverte : uniquement des chemins internes.
export function cheminInterne(valeur: unknown, defaut = "/onboarding"): string {
  if (typeof valeur !== "string") return defaut;
  if (!/^\/(?!\/)[A-Za-z0-9\-/_?=&.]*$/.test(valeur) || valeur.includes("\\")) return defaut;
  return valeur;
}
