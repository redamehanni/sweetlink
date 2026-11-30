import "server-only";
import { cache } from "react";
import { exigerUtilisateur } from "@/features/auth/session";
import type { Database } from "@/lib/supabase/database.types";
import { creerClientServeur } from "@/lib/supabase/server";

export type DecisionEssai = Database["public"]["Enums"]["trial_decision"];
export type EtapeCourante = "mobile" | "boulangerie" | "catalogue" | "horaires" | "activation" | "espace";

export const CHEMINS_ETAPES: Record<EtapeCourante, string> = {
  mobile: "/onboarding/mobile",
  boulangerie: "/onboarding/boulangerie",
  catalogue: "/onboarding/catalogue",
  horaires: "/onboarding/horaires",
  activation: "/onboarding/activation",
  espace: "/app",
};

export function etapeEntreprise(entreprise: { onboarding_step: number; status: string }): EtapeCourante {
  if (entreprise.onboarding_step < 4) return "catalogue";
  if (entreprise.onboarding_step === 4) return "horaires";
  return entreprise.status === "onboarding" ? "activation" : "espace";
}

export const lireEtatOnboarding = cache(async () => {
  const utilisateur = await exigerUtilisateur();
  const supabase = await creerClientServeur();

  const [profil, adhesion] = await Promise.all([
    supabase.from("profiles").select("full_name, phone, phone_verified_at").eq("id", utilisateur.id).maybeSingle(),
    supabase
      .from("business_members")
      .select("businesses (id, name, slug, siret, siret_verified_at, city, onboarding_step, status)")
      .eq("user_id", utilisateur.id)
      .eq("role", "owner")
      .limit(1)
      .maybeSingle(),
  ]);
  if (profil.error || adhesion.error) {
    throw new Error("Lecture de l'onboarding impossible");
  }

  const entreprise = adhesion.data?.businesses ?? null;
  let essai: { decision: DecisionEssai; demandeLe: string; finLe: string | null } | null = null;
  if (entreprise) {
    const statut = await supabase.rpc("my_trial_status", { target_business: entreprise.id });
    const ligne = statut.data?.[0];
    if (ligne) essai = { decision: ligne.decision, demandeLe: ligne.requested_at, finLe: ligne.trial_ends_at };
  }

  const mobileVerifie = Boolean(profil.data?.phone_verified_at);
  const etape: EtapeCourante = !mobileVerifie
    ? "mobile"
    : !entreprise
      ? "boulangerie"
      : etapeEntreprise(entreprise);

  return { utilisateur, profil: profil.data, mobileVerifie, entreprise, essai, etape };
});
