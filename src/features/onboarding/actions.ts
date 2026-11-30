"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { exigerUtilisateur } from "@/features/auth/session";
import { emailJetable, normaliserAdresse, normaliserEmail, slugifier } from "@/features/identite/normalisation";
import { nettoyerNumero, siretValide } from "@/features/identite/siret";
import { lireMobile, lireTelephone, masquerMobile } from "@/features/identite/telephone";
import { rechercherSiret } from "@/features/sirene/client";
import type { ResultatSirene } from "@/features/sirene/interpreter";
import { envoyerSms } from "@/features/sms/envoyer";
import { lireEnvironnementServeur } from "@/lib/env/server";
import { AppError, messagePublic } from "@/lib/errors";
import { erreursDeChamps, type EtatFormulaire } from "@/lib/formulaire";
import { lireContexteRequete, lireSecretAntifraude, sousLaLimite } from "@/lib/securite/contexte";
import {
  chiffrer,
  dechiffrer,
  egalesEnTempsConstant,
  empreinteOtp,
  genererCodeOtp,
  hmac,
} from "@/lib/securite/crypto";
import { lireJetonTurnstile, verifierTurnstile } from "@/lib/securite/turnstile";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { creerClientServeur } from "@/lib/supabase/server";

function texte(formulaire: FormData, champ: string): string {
  const valeur = formulaire.get(champ);
  return typeof valeur === "string" ? valeur.trim() : "";
}

function echec(precedent: EtatFormulaire, message: string, extra: Partial<EtatFormulaire> = {}): EtatFormulaire {
  return { statut: "erreur", message, essai: (precedent.essai ?? 0) + 1, ...extra };
}

async function mobileDejaVerifie(utilisateur: string): Promise<boolean> {
  const supabase = await creerClientServeur();
  const { data } = await supabase.from("profiles").select("phone_verified_at").eq("id", utilisateur).maybeSingle();
  return Boolean(data?.phone_verified_at);
}

// ---------------------------------------------------------------------------
// Mobile
// ---------------------------------------------------------------------------

const MESSAGES_ENVOI: Record<string, string> = {
  cooldown: "Un code vient d'être envoyé. Patientez une minute avant d'en demander un autre.",
  phone_hour: "Trop de codes envoyés à ce numéro. Réessayez dans une heure.",
  phone_day: "Trop de codes envoyés à ce numéro aujourd'hui. Réessayez demain.",
  user_day: "Trop de codes demandés aujourd'hui. Réessayez demain.",
  cap: "L'envoi de SMS est momentanément suspendu. Réessayez plus tard ou contactez le support.",
};

export async function envoyerCodeSms(precedent: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const utilisateur = await exigerUtilisateur();
  if (await mobileDejaVerifie(utilisateur.id)) redirect("/onboarding/boulangerie");

  const saisie = texte(formulaire, "mobile");
  const mobile = lireMobile(saisie);
  if (!mobile) {
    return echec(precedent, "Numéro de mobile invalide.", {
      erreurs: { mobile: "Numéro de mobile français invalide (06, 07 ou DROM)." },
      valeurs: { mobile: saisie },
    });
  }

  try {
    const contexte = await lireContexteRequete();
    if (!(await verifierTurnstile(lireJetonTurnstile(formulaire), contexte.ip))) {
      return echec(precedent, "La vérification anti-robot a échoué. Réessayez.", { valeurs: { mobile: saisie } });
    }

    const secret = lireSecretAntifraude();
    const code = genererCodeOtp();
    const { data, error } = await creerClientAdmin().rpc("issue_phone_code", {
      p_user: utilisateur.id,
      p_phone_hmac: hmac(secret, "phone", mobile.e164),
      p_phone_encrypted: chiffrer(secret, mobile.e164),
      p_code_hmac: empreinteOtp(secret, utilisateur.id, mobile.e164, code),
      p_daily_cap: lireEnvironnementServeur().SMS_DAILY_CAP ?? 100,
    });
    if (error) throw new AppError("sms", "Service momentanément indisponible. Réessayez dans un instant.", 503);

    const statut = data?.[0]?.status ?? "cap";
    if (statut !== "ok") {
      return echec(precedent, MESSAGES_ENVOI[statut] ?? MESSAGES_ENVOI.cap, { valeurs: { mobile: saisie } });
    }

    await envoyerSms(mobile.e164, `Votre code Sweet Link : ${code} (valable 10 min). Ne le communiquez à personne.`);
  } catch (erreur) {
    return echec(precedent, messagePublic(erreur), { valeurs: { mobile: saisie } });
  }

  return {
    statut: "succes",
    message: `Code envoyé au ${masquerMobile(mobile.e164)}. Il est valable 10 minutes.`,
    valeurs: { mobile: mobile.national },
    essai: (precedent.essai ?? 0) + 1,
  };
}

const MESSAGES_TENTATIVE: Record<string, string> = {
  none: "Aucun code en cours. Demandez un nouveau code.",
  expired: "Ce code a expiré. Demandez un nouveau code.",
  locked: "Trop d'essais pour ce code. Demandez un nouveau code.",
};

export async function verifierCodeSms(precedent: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const utilisateur = await exigerUtilisateur();
  if (await mobileDejaVerifie(utilisateur.id)) redirect("/onboarding/boulangerie");

  const code = nettoyerNumero(texte(formulaire, "code"));
  if (!/^[0-9]{6}$/.test(code)) {
    return echec(precedent, "Le code comporte 6 chiffres.", { erreurs: { code: "Le code comporte 6 chiffres." } });
  }

  try {
    if (!(await sousLaLimite("verification-sms", utilisateur.id, 15, "1 hour"))) {
      return echec(precedent, "Trop de tentatives. Réessayez dans une heure.");
    }

    const admin = creerClientAdmin();
    const { data, error } = await admin.rpc("phone_code_attempt", { p_user: utilisateur.id });
    const tentative = data?.[0];
    if (error || !tentative) throw new AppError("sms", "Service momentanément indisponible.", 503);
    if (tentative.status !== "ok") {
      return echec(precedent, MESSAGES_TENTATIVE[tentative.status] ?? MESSAGES_TENTATIVE.none);
    }

    const secret = lireSecretAntifraude();
    const e164 = dechiffrer(secret, tentative.phone_encrypted);
    if (!egalesEnTempsConstant(empreinteOtp(secret, utilisateur.id, e164, code), tentative.code_hmac)) {
      return echec(precedent, "Code incorrect.", { erreurs: { code: "Code incorrect." } });
    }

    const confirmation = await admin.rpc("confirm_phone_code", {
      p_verification: tentative.verification_id,
      p_user: utilisateur.id,
      p_phone_e164: e164,
    });
    if (confirmation.error) {
      return echec(precedent, MESSAGES_TENTATIVE.expired);
    }
  } catch (erreur) {
    return echec(precedent, messagePublic(erreur));
  }

  redirect("/onboarding/boulangerie");
}

// ---------------------------------------------------------------------------
// Boulangerie et SIRET
// ---------------------------------------------------------------------------

function valeursPreRemplies(resultat: ResultatSirene): Record<string, string> {
  return {
    siret: resultat.siret,
    etatSirene: resultat.etat,
    nom: resultat.nomCommercial ?? resultat.raisonSociale ?? "",
    raisonSociale: resultat.raisonSociale ?? "",
    adresse: resultat.adresse?.ligne ?? "",
    codePostal: resultat.adresse?.codePostal ?? "",
    ville: resultat.adresse?.ville ?? "",
  };
}

const MESSAGES_SIRENE: Record<ResultatSirene["etat"], { statut: EtatFormulaire["statut"]; texte: string }> = {
  active: { statut: "succes", texte: "Établissement trouvé dans le répertoire Sirene. Vérifiez et complétez les informations." },
  inactive: {
    statut: "avertissement",
    texte:
      "Selon le répertoire Sirene, cet établissement est fermé. Vous pouvez continuer, mais l'essai gratuit ne pourra pas être accordé automatiquement.",
  },
  not_found: {
    statut: "avertissement",
    texte:
      "Ce SIRET est introuvable ou non diffusible dans le répertoire Sirene. Vérifiez le numéro ; si vous continuez, votre demande d'essai sera examinée.",
  },
  unavailable: {
    statut: "avertissement",
    texte:
      "Le répertoire Sirene ne répond pas pour le moment. Vous pouvez continuer : la vérification sera refaite avant d'accorder l'essai.",
  },
};

export async function rechercherEtablissement(precedent: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const utilisateur = await exigerUtilisateur();
  const siret = nettoyerNumero(texte(formulaire, "siret"));
  if (!siretValide(siret)) {
    return echec(precedent, "Ce numéro SIRET n'est pas valide.", {
      erreurs: { siret: "14 chiffres attendus. Le numéro saisi ne passe pas le contrôle de validité." },
      valeurs: { siret },
    });
  }

  try {
    if (!(await sousLaLimite("recherche-siret", utilisateur.id, 10, "1 hour"))) {
      return echec(precedent, "Trop de recherches. Réessayez dans une heure.", { valeurs: { siret } });
    }
    const resultat = await rechercherSiret(siret);
    const message = MESSAGES_SIRENE[resultat.etat];
    return {
      statut: message.statut,
      message: resultat.diffusionPartielle
        ? `${message.texte} Certaines informations ne sont pas publiques : complétez-les vous-même.`
        : message.texte,
      valeurs: valeursPreRemplies(resultat),
      essai: (precedent.essai ?? 0) + 1,
    };
  } catch (erreur) {
    return echec(precedent, messagePublic(erreur), { valeurs: { siret } });
  }
}

const boutiqueSchema = z.object({
  siret: z.string().refine(siretValide, "SIRET invalide."),
  nom: z.string().min(2, "Indiquez le nom de la boutique.").max(80, "80 caractères maximum."),
  adresse: z.string().min(3, "Indiquez l'adresse.").max(200, "200 caractères maximum."),
  codePostal: z.string().regex(/^[0-9]{5}$/, "Code postal à 5 chiffres."),
  ville: z.string().min(1, "Indiquez la ville.").max(80, "80 caractères maximum."),
  telephone: z
    .string()
    .transform((valeur, contexte) => {
      if (!valeur) return null;
      const numero = lireTelephone(valeur);
      if (!numero) {
        contexte.addIssue({ code: "custom", message: "Numéro de téléphone invalide." });
        return z.NEVER;
      }
      return numero.e164;
    }),
  description: z.string().max(500, "500 caractères maximum."),
  instagram: z
    .string()
    .regex(/^@?[A-Za-z0-9._]{1,30}$|^$/, "Nom de compte Instagram invalide.")
    .transform((valeur) => valeur.replace(/^@/, "") || null),
  siteWeb: z
    .string()
    .max(200)
    .refine((valeur) => !valeur || /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(valeur), "Adresse web invalide (https://…).")
    .transform((valeur) => valeur || null),
});

const ERREURS_CREATION: Record<string, string> = {
  email_non_confirme: "Confirmez d'abord votre adresse email.",
  mobile_non_verifie: "Vérifiez d'abord votre numéro de mobile.",
  deja_membre: "Vous avez déjà une boutique.",
  siret_invalide: "SIRET invalide.",
};

export async function creerBoutique(precedent: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const utilisateur = await exigerUtilisateur();
  const champs = ["siret", "nom", "adresse", "codePostal", "ville", "telephone", "description", "instagram", "siteWeb"];
  const valeurs = Object.fromEntries(champs.map((champ) => [champ, texte(formulaire, champ)]));
  valeurs.siret = nettoyerNumero(valeurs.siret);
  valeurs.etatSirene = texte(formulaire, "etatSirene");
  valeurs.raisonSociale = texte(formulaire, "raisonSociale");

  const lecture = boutiqueSchema.safeParse(valeurs);
  if (!lecture.success) {
    return echec(precedent, "Vérifiez les champs signalés.", { erreurs: erreursDeChamps(lecture.error), valeurs });
  }
  const saisie = lecture.data;

  let entreprise: string;
  try {
    // Le SIREN, l'état et l'activité viennent du serveur, jamais du formulaire.
    const sirene = await rechercherSiret(saisie.siret);
    const admin = creerClientAdmin();
    const creation = await admin.rpc("create_business_for_owner", {
      p_user: utilisateur.id,
      p_name: saisie.nom,
      p_slug_base: slugifier(saisie.nom),
      p_siret: saisie.siret,
      p_sirene_verified: sirene.etat === "active",
      p_legal_name: sirene.raisonSociale ?? undefined,
      p_ape_code: sirene.ape ?? undefined,
      p_address_line: saisie.adresse,
      p_postal_code: saisie.codePostal,
      p_city: saisie.ville,
      p_phone: saisie.telephone ?? undefined,
      p_contact_email: utilisateur.email,
      p_description: saisie.description,
      p_instagram: saisie.instagram ?? undefined,
      p_website: saisie.siteWeb ?? undefined,
    });
    if (creation.error || !creation.data) {
      const message = ERREURS_CREATION[creation.error?.message ?? ""];
      return echec(precedent, message ?? "La boutique n'a pas pu être créée. Réessayez.", { valeurs });
    }
    entreprise = creation.data;

    await demanderEssai(entreprise, utilisateur.id, utilisateur.email, sirene);
  } catch (erreur) {
    return echec(precedent, messagePublic(erreur), { valeurs });
  }

  redirect("/onboarding/essai");
}

// ---------------------------------------------------------------------------
// Essai gratuit
// ---------------------------------------------------------------------------

async function demanderEssai(entreprise: string, utilisateur: string, email: string, sirene: ResultatSirene) {
  const secret = lireSecretAntifraude();
  const admin = creerClientAdmin();
  const contexte = await lireContexteRequete();

  const [profil, boutique] = await Promise.all([
    admin.from("profiles").select("phone").eq("id", utilisateur).single(),
    admin.from("businesses").select("address_line, postal_code, city").eq("id", entreprise).single(),
  ]);
  const adresse =
    sirene.adresse ??
    (boutique.data?.address_line && boutique.data.postal_code && boutique.data.city
      ? { ligne: boutique.data.address_line, codePostal: boutique.data.postal_code, ville: boutique.data.city }
      : null);

  const { error } = await admin.rpc("request_trial", {
    p_business: entreprise,
    p_user: utilisateur,
    p_sirene_state: sirene.etat,
    p_ape_code: sirene.ape ?? undefined,
    p_email_hmac: hmac(secret, "email", normaliserEmail(email)),
    p_phone_hmac: profil.data?.phone ? hmac(secret, "phone", profil.data.phone) : undefined,
    p_device_hmac: contexte.appareilHmac ?? undefined,
    p_ip_hmac: contexte.ipHmac ?? undefined,
    p_address_hmac: adresse
      ? hmac(secret, "address", normaliserAdresse(adresse.ligne, adresse.codePostal, adresse.ville))
      : undefined,
    p_disposable_email: emailJetable(email),
  });
  if (error) {
    throw new AppError("essai", "Votre boutique est créée, mais la demande d'essai a échoué. Relancez-la.", 503);
  }
}

export async function relancerDemandeEssai(precedent: EtatFormulaire): Promise<EtatFormulaire> {
  const utilisateur = await exigerUtilisateur();
  const supabase = await creerClientServeur();
  const { data } = await supabase
    .from("business_members")
    .select("businesses (id, siret)")
    .eq("user_id", utilisateur.id)
    .eq("role", "owner")
    .limit(1)
    .maybeSingle();
  const entreprise = data?.businesses;
  if (!entreprise?.siret) return echec(precedent, "Aucune boutique à vérifier.");

  try {
    if (!(await sousLaLimite("relance-essai", utilisateur.id, 5, "1 hour"))) {
      return echec(precedent, "Trop de tentatives. Réessayez dans une heure.");
    }
    const sirene = await rechercherSiret(entreprise.siret);
    await demanderEssai(entreprise.id, utilisateur.id, utilisateur.email, sirene);
  } catch (erreur) {
    return echec(precedent, messagePublic(erreur));
  }

  redirect("/onboarding/essai");
}

export async function contesterDecision(precedent: EtatFormulaire, formulaire: FormData): Promise<EtatFormulaire> {
  const utilisateur = await exigerUtilisateur();
  const message = texte(formulaire, "message");
  if (message.length < 10 || message.length > 2000) {
    return echec(precedent, "Votre message doit faire entre 10 et 2000 caractères.", {
      erreurs: { message: "Entre 10 et 2000 caractères." },
      valeurs: { message },
    });
  }

  const supabase = await creerClientServeur();
  const { data } = await supabase
    .from("business_members")
    .select("business_id")
    .eq("user_id", utilisateur.id)
    .eq("role", "owner")
    .limit(1)
    .maybeSingle();
  if (!data) return echec(precedent, "Aucune boutique trouvée.");

  const { error } = await supabase.rpc("contest_trial_decision", { target_business: data.business_id, message });
  if (error) {
    return echec(precedent, "La contestation n'a pas pu être envoyée. Réessayez.", { valeurs: { message } });
  }

  return {
    statut: "succes",
    message: "Votre demande a bien été transmise. Une personne de l'équipe vous répondra par email.",
    essai: (precedent.essai ?? 0) + 1,
  };
}
