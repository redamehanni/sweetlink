"use server";

import { redirect } from "next/navigation";
import { journaliser, lireContexteRequete, sousLaLimite } from "@/lib/securite/contexte";
import { lireJetonTurnstile } from "@/lib/securite/turnstile";
import { erreursDeChamps, type EtatFormulaire } from "@/lib/formulaire";
import { messagePublic } from "@/lib/errors";
import { creerClientServeur } from "@/lib/supabase/server";
import { normaliserEmail } from "@/features/identite/normalisation";
import { connexionSchema, emailSeulSchema, inscriptionSchema, nouveauMotDePasseSchema } from "./schemas";
import { cheminInterne, lireUtilisateur } from "./session";

function texte(formulaire: FormData, champ: string): string {
  const valeur = formulaire.get(champ);
  return typeof valeur === "string" ? valeur : "";
}

function echec(precedent: EtatFormulaire, message: string, extra: Partial<EtatFormulaire> = {}): EtatFormulaire {
  return { statut: "erreur", message, essai: (precedent.essai ?? 0) + 1, ...extra };
}

function messageAuth(code: string | undefined): string {
  switch (code) {
    case "captcha_failed":
      return "La vérification anti-robot a échoué. Réessayez.";
    case "invalid_credentials":
      return "Email ou mot de passe incorrect.";
    case "email_not_confirmed":
      return "Confirmez d'abord votre adresse email : le lien vous a été envoyé à l'inscription.";
    case "weak_password":
      return "Mot de passe trop faible : 10 caractères minimum, avec des lettres et des chiffres.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Trop de demandes. Patientez une minute avant de réessayer.";
    case "same_password":
      return "Choisissez un mot de passe différent de l'ancien.";
    default:
      return "Une erreur est survenue. Réessayez dans un instant.";
  }
}

export async function inscrire(precedent: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const valeurs = {
    nomComplet: texte(formulaire, "nomComplet"),
    email: texte(formulaire, "email"),
    mobile: texte(formulaire, "mobile"),
  };
  const lecture = inscriptionSchema.safeParse({
    ...valeurs,
    motDePasse: texte(formulaire, "motDePasse"),
    conditions: texte(formulaire, "conditions"),
  });
  if (!lecture.success) {
    return echec(precedent, "Vérifiez les champs signalés.", { erreurs: erreursDeChamps(lecture.error), valeurs });
  }

  try {
    const contexte = await lireContexteRequete();
    if (contexte.appareilHmac && !(await sousLaLimite("inscription-appareil", contexte.appareilHmac, 3, "1 day"))) {
      await journaliser("signup_blocked", { contexte, metadonnees: { motif: "appareil" } });
      return echec(precedent, "Trop d'inscriptions depuis cet appareil aujourd'hui. Réessayez demain.", { valeurs });
    }
    if (contexte.ipHmac) {
      const heure = await sousLaLimite("inscription-ip-heure", contexte.ipHmac, 5, "1 hour");
      const jour = await sousLaLimite("inscription-ip-jour", contexte.ipHmac, 20, "1 day");
      if (!heure || !jour) {
        await journaliser("signup_ip_limit", { contexte });
      }
    }

    const supabase = await creerClientServeur();
    const { data, error } = await supabase.auth.signUp({
      email: lecture.data.email,
      password: lecture.data.motDePasse,
      options: {
        captchaToken: lireJetonTurnstile(formulaire),
        data: { full_name: lecture.data.nomComplet, mobile: lecture.data.mobile },
      },
    });
    if (error) {
      return echec(precedent, messageAuth(error.code), { valeurs });
    }

    const nouveau = (data.user?.identities?.length ?? 0) > 0;
    await journaliser("signup", {
      utilisateur: nouveau ? data.user?.id : undefined,
      contexte,
      metadonnees: { nouveau_compte: nouveau },
    });
  } catch (erreur) {
    return echec(precedent, messagePublic(erreur), { valeurs });
  }

  redirect("/inscription/email-envoye");
}

export async function renvoyerConfirmation(precedent: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const lecture = emailSeulSchema.safeParse({ email: texte(formulaire, "email") });
  if (!lecture.success) {
    return echec(precedent, "Adresse email invalide.", { erreurs: erreursDeChamps(lecture.error) });
  }

  try {
    if (!(await sousLaLimite("renvoi-email", normaliserEmail(lecture.data.email), 5, "1 hour"))) {
      return echec(precedent, "Trop de demandes pour cette adresse. Réessayez dans une heure.");
    }
    const supabase = await creerClientServeur();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: lecture.data.email,
      options: { captchaToken: lireJetonTurnstile(formulaire) },
    });
    if (error && ["captcha_failed", "over_email_send_rate_limit", "over_request_rate_limit"].includes(error.code ?? "")) {
      return echec(precedent, messageAuth(error.code));
    }
  } catch (erreur) {
    return echec(precedent, messagePublic(erreur));
  }

  return {
    statut: "succes",
    message: "Si un compte en attente correspond à cette adresse, un nouveau lien vient d'être envoyé.",
    essai: (precedent.essai ?? 0) + 1,
  };
}

export async function connecter(precedent: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const valeurs = { email: texte(formulaire, "email") };
  const lecture = connexionSchema.safeParse({ ...valeurs, motDePasse: texte(formulaire, "motDePasse") });
  if (!lecture.success) {
    return echec(precedent, "Vérifiez les champs signalés.", { erreurs: erreursDeChamps(lecture.error), valeurs });
  }

  try {
    if (!(await sousLaLimite("connexion", normaliserEmail(lecture.data.email), 10, "15 minutes"))) {
      return echec(precedent, "Trop de tentatives. Patientez un quart d'heure ou réinitialisez votre mot de passe.", {
        valeurs,
      });
    }
    const supabase = await creerClientServeur();
    const { error } = await supabase.auth.signInWithPassword({
      email: lecture.data.email,
      password: lecture.data.motDePasse,
      options: { captchaToken: lireJetonTurnstile(formulaire) },
    });
    if (error) {
      return echec(precedent, messageAuth(error.code), { valeurs });
    }
  } catch (erreur) {
    return echec(precedent, messagePublic(erreur), { valeurs });
  }

  redirect(cheminInterne(formulaire.get("suite")));
}

export async function demanderReinitialisation(precedent: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const lecture = emailSeulSchema.safeParse({ email: texte(formulaire, "email") });
  if (!lecture.success) {
    return echec(precedent, "Adresse email invalide.", { erreurs: erreursDeChamps(lecture.error) });
  }

  try {
    if (!(await sousLaLimite("reinitialisation", normaliserEmail(lecture.data.email), 5, "1 hour"))) {
      return echec(precedent, "Trop de demandes pour cette adresse. Réessayez dans une heure.");
    }
    const supabase = await creerClientServeur();
    const { error } = await supabase.auth.resetPasswordForEmail(lecture.data.email, {
      captchaToken: lireJetonTurnstile(formulaire),
    });
    if (error && ["captcha_failed", "over_email_send_rate_limit", "over_request_rate_limit"].includes(error.code ?? "")) {
      return echec(precedent, messageAuth(error.code));
    }
  } catch (erreur) {
    return echec(precedent, messagePublic(erreur));
  }

  return {
    statut: "succes",
    message: "Si un compte correspond à cette adresse, vous allez recevoir un lien valable une heure.",
    essai: (precedent.essai ?? 0) + 1,
  };
}

export async function definirNouveauMotDePasse(precedent: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const utilisateur = await lireUtilisateur();
  if (!utilisateur) {
    return echec(precedent, "Votre lien a expiré. Demandez un nouveau lien de réinitialisation.");
  }

  const lecture = nouveauMotDePasseSchema.safeParse({
    motDePasse: texte(formulaire, "motDePasse"),
    confirmation: texte(formulaire, "confirmation"),
  });
  if (!lecture.success) {
    return echec(precedent, "Vérifiez les champs signalés.", { erreurs: erreursDeChamps(lecture.error) });
  }

  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.updateUser({ password: lecture.data.motDePasse });
  if (error) {
    return echec(precedent, messageAuth(error.code));
  }
  await journaliser("password_changed", { utilisateur: utilisateur.id });

  redirect("/onboarding");
}

export async function deconnecter() {
  const supabase = await creerClientServeur();
  await supabase.auth.signOut();
  redirect("/connexion");
}
