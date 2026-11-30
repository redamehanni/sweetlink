"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { BoutonEnvoi } from "@/components/formulaires/bouton-envoi";
import { Champ } from "@/components/formulaires/champ";
import { MessageFormulaire } from "@/components/formulaires/message";
import { Turnstile } from "@/components/formulaires/turnstile";
import { ETAT_INITIAL } from "@/lib/formulaire";
import {
  connecter,
  definirNouveauMotDePasse,
  demanderReinitialisation,
  inscrire,
  renvoyerConfirmation,
} from "./actions";

const AIDE_MOT_DE_PASSE = "10 caractères minimum, avec au moins une lettre et un chiffre.";

export function FormulaireInscription() {
  const [etat, action, enCours] = useActionState(inscrire, ETAT_INITIAL);
  const [captchaPret, setCaptchaPret] = useState(false);
  const erreurs = etat.erreurs ?? {};

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <MessageFormulaire etat={etat} />
      <Champ
        nom="nomComplet"
        libelle="Votre nom"
        autoComplete="name"
        required
        maxLength={120}
        defaultValue={etat.valeurs?.nomComplet}
        erreur={erreurs.nomComplet}
      />
      <Champ
        nom="email"
        libelle="Adresse email"
        type="email"
        autoComplete="email"
        required
        defaultValue={etat.valeurs?.email}
        erreur={erreurs.email}
      />
      <Champ
        nom="motDePasse"
        libelle="Mot de passe"
        type="password"
        autoComplete="new-password"
        required
        minLength={10}
        aide={AIDE_MOT_DE_PASSE}
        erreur={erreurs.motDePasse}
      />
      <Champ
        nom="mobile"
        libelle="Téléphone mobile"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        required
        defaultValue={etat.valeurs?.mobile}
        aide="Un code de vérification vous sera envoyé par SMS."
        erreur={erreurs.mobile}
      />
      <div className="flex flex-col gap-1.5">
        <label className="flex items-start gap-3 text-sm text-text">
          <input type="checkbox" name="conditions" required className="mt-1 size-5 shrink-0 accent-primary" />
          <span>
            J’accepte que mes informations soient traitées pour créer mon compte, vérifier mon entreprise et prévenir
            les abus de l’essai gratuit, comme décrit ci-dessous.
          </span>
        </label>
        {erreurs.conditions ? <p className="text-sm font-medium text-danger-text">{erreurs.conditions}</p> : null}
      </div>
      <Turnstile essai={etat.essai} surEtat={setCaptchaPret} />
      <BoutonEnvoi enCours={enCours} desactive={!captchaPret} libelleEnCours="Création du compte…">
        Créer mon compte
      </BoutonEnvoi>
      <MentionDonnees />
    </form>
  );
}

function MentionDonnees() {
  return (
    <div className="flex flex-col gap-2 rounded-input bg-bg-muted p-4 text-xs leading-relaxed text-text-muted">
      <p className="font-medium text-heading">Vos données</p>
      <p>
        Sweet Link utilise votre nom, votre email et votre mobile pour gérer votre compte. Votre numéro SIRET est
        vérifié auprès du répertoire Sirene de l’INSEE.
      </p>
      <p>
        Pour éviter qu’un même commerce enchaîne les essais gratuits, nous conservons des empreintes chiffrées
        (irréversibles) de votre email, mobile, adresse, d’un identifiant aléatoire d’appareil et d’une partie de
        votre adresse IP. Ces empreintes ne sont jamais montrées à d’autres commerçants et ne servent qu’à cette
        vérification. Aucune décision définitive n’est prise sur la seule base de votre adresse IP : un refus peut
        toujours être contesté et revu par une personne.
      </p>
    </div>
  );
}

export function FormulaireRenvoi() {
  const [etat, action, enCours] = useActionState(renvoyerConfirmation, ETAT_INITIAL);
  const [captchaPret, setCaptchaPret] = useState(false);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <MessageFormulaire etat={etat} />
      <Champ nom="email" libelle="Adresse email" type="email" autoComplete="email" required erreur={etat.erreurs?.email} />
      <Turnstile essai={etat.essai} surEtat={setCaptchaPret} />
      <BoutonEnvoi enCours={enCours} desactive={!captchaPret}>
        Renvoyer le lien
      </BoutonEnvoi>
    </form>
  );
}

export function FormulaireConnexion({ suite }: { suite?: string }) {
  const [etat, action, enCours] = useActionState(connecter, ETAT_INITIAL);
  const [captchaPret, setCaptchaPret] = useState(false);
  const erreurs = etat.erreurs ?? {};

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <MessageFormulaire etat={etat} />
      {suite ? <input type="hidden" name="suite" value={suite} /> : null}
      <Champ
        nom="email"
        libelle="Adresse email"
        type="email"
        autoComplete="email"
        required
        defaultValue={etat.valeurs?.email}
        erreur={erreurs.email}
      />
      <Champ
        nom="motDePasse"
        libelle="Mot de passe"
        type="password"
        autoComplete="current-password"
        required
        erreur={erreurs.motDePasse}
      />
      <Link href="/mot-de-passe-oublie" className="self-end text-sm text-text-muted underline underline-offset-4">
        Mot de passe oublié ?
      </Link>
      <Turnstile essai={etat.essai} surEtat={setCaptchaPret} />
      <BoutonEnvoi enCours={enCours} desactive={!captchaPret} libelleEnCours="Connexion…">
        Se connecter
      </BoutonEnvoi>
    </form>
  );
}

export function FormulaireMotDePasseOublie() {
  const [etat, action, enCours] = useActionState(demanderReinitialisation, ETAT_INITIAL);
  const [captchaPret, setCaptchaPret] = useState(false);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <MessageFormulaire etat={etat} />
      <Champ nom="email" libelle="Adresse email" type="email" autoComplete="email" required erreur={etat.erreurs?.email} />
      <Turnstile essai={etat.essai} surEtat={setCaptchaPret} />
      <BoutonEnvoi enCours={enCours} desactive={!captchaPret}>
        Recevoir un lien
      </BoutonEnvoi>
    </form>
  );
}

export function FormulaireNouveauMotDePasse() {
  const [etat, action, enCours] = useActionState(definirNouveauMotDePasse, ETAT_INITIAL);
  const erreurs = etat.erreurs ?? {};

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <MessageFormulaire etat={etat} />
      <Champ
        nom="motDePasse"
        libelle="Nouveau mot de passe"
        type="password"
        autoComplete="new-password"
        required
        minLength={10}
        aide={AIDE_MOT_DE_PASSE}
        erreur={erreurs.motDePasse}
      />
      <Champ
        nom="confirmation"
        libelle="Confirmez le mot de passe"
        type="password"
        autoComplete="new-password"
        required
        erreur={erreurs.confirmation}
      />
      <BoutonEnvoi enCours={enCours}>Enregistrer</BoutonEnvoi>
    </form>
  );
}
