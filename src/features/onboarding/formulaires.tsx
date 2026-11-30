"use client";

import { useActionState, useState } from "react";
import { BoutonEnvoi } from "@/components/formulaires/bouton-envoi";
import { Champ } from "@/components/formulaires/champ";
import { MessageFormulaire } from "@/components/formulaires/message";
import { Turnstile } from "@/components/formulaires/turnstile";
import { Button } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/input";
import { ETAT_INITIAL } from "@/lib/formulaire";
import {
  contesterDecision,
  creerBoutique,
  envoyerCodeSms,
  rechercherEtablissement,
  relancerDemandeEssai,
  verifierCodeSms,
} from "./actions";

export function FormulaireMobile({ mobileInitial }: { mobileInitial: string }) {
  const [envoi, actionEnvoi, envoiEnCours] = useActionState(envoyerCodeSms, ETAT_INITIAL);
  const [verification, actionVerification, verificationEnCours] = useActionState(verifierCodeSms, ETAT_INITIAL);
  const [captchaPret, setCaptchaPret] = useState(false);
  const [modifier, setModifier] = useState(false);
  const codeEnvoye = envoi.statut === "succes" && !modifier;

  if (codeEnvoye) {
    return (
      <div className="flex flex-col gap-4">
        <MessageFormulaire etat={verification.statut === "inactif" ? envoi : verification} />
        <form action={actionVerification} className="flex flex-col gap-4" noValidate>
          <Champ
            nom="code"
            libelle="Code reçu par SMS"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            className="text-2xl tracking-[0.4em]"
            erreur={verification.erreurs?.code}
          />
          <BoutonEnvoi enCours={verificationEnCours} libelleEnCours="Vérification…">
            Vérifier
          </BoutonEnvoi>
        </form>
        <Button variante="fantome" taille="sm" className="self-start" onClick={() => setModifier(true)}>
          Changer de numéro ou recevoir un nouveau code
        </Button>
      </div>
    );
  }

  return (
    <form
      action={(formulaire) => {
        setModifier(false);
        actionEnvoi(formulaire);
      }}
      className="flex flex-col gap-4"
      noValidate
    >
      <MessageFormulaire etat={envoi} />
      <Champ
        nom="mobile"
        libelle="Téléphone mobile"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        required
        defaultValue={envoi.valeurs?.mobile ?? mobileInitial}
        erreur={envoi.erreurs?.mobile}
      />
      <Turnstile essai={envoi.essai} surEtat={setCaptchaPret} />
      <BoutonEnvoi enCours={envoiEnCours} desactive={!captchaPret} libelleEnCours="Envoi du code…">
        Recevoir le code par SMS
      </BoutonEnvoi>
    </form>
  );
}

export function FormulaireBoutique() {
  const [recherche, actionRecherche, rechercheEnCours] = useActionState(rechercherEtablissement, ETAT_INITIAL);
  const [creation, actionCreation, creationEnCours] = useActionState(creerBoutique, ETAT_INITIAL);
  const trouve = recherche.valeurs?.etatSirene ? recherche.valeurs : undefined;
  const prefill = creation.valeurs && creation.valeurs.siret === trouve?.siret ? creation.valeurs : trouve;
  const erreurs = creation.erreurs ?? {};

  return (
    <div className="flex flex-col gap-6">
      <form action={actionRecherche} className="flex flex-col gap-3" noValidate>
        <Champ
          nom="siret"
          libelle="Numéro SIRET de la boutique"
          inputMode="numeric"
          autoComplete="off"
          required
          defaultValue={recherche.valeurs?.siret}
          aide="14 chiffres, visibles sur votre extrait Kbis ou sur annuaire-entreprises.data.gouv.fr."
          erreur={recherche.erreurs?.siret}
        />
        <BoutonEnvoi enCours={rechercheEnCours} libelleEnCours="Recherche…">
          Rechercher
        </BoutonEnvoi>
        <MessageFormulaire etat={recherche} />
      </form>

      {prefill ? (
        <form
          key={`${prefill.siret}-${recherche.essai ?? 0}`}
          action={actionCreation}
          className="flex flex-col gap-4 border-t border-border pt-6"
          noValidate
        >
          <MessageFormulaire etat={creation} />
          <input type="hidden" name="siret" value={prefill.siret} />
          <input type="hidden" name="etatSirene" value={prefill.etatSirene ?? ""} />
          <input type="hidden" name="raisonSociale" value={prefill.raisonSociale ?? ""} />
          {prefill.raisonSociale ? (
            <p className="text-sm text-text-muted">
              Raison sociale : <span className="font-medium text-heading">{prefill.raisonSociale}</span>
            </p>
          ) : null}
          <Champ
            nom="nom"
            libelle="Nom commercial"
            required
            maxLength={80}
            defaultValue={prefill.nom}
            aide="Le nom affiché sur votre boutique en ligne."
            erreur={erreurs.nom}
          />
          <Champ
            nom="adresse"
            libelle="Adresse"
            autoComplete="street-address"
            required
            defaultValue={prefill.adresse}
            erreur={erreurs.adresse}
          />
          <div className="grid grid-cols-[8rem_1fr] gap-3">
            <Champ
              nom="codePostal"
              libelle="Code postal"
              inputMode="numeric"
              autoComplete="postal-code"
              required
              maxLength={5}
              defaultValue={prefill.codePostal}
              erreur={erreurs.codePostal}
            />
            <Champ
              nom="ville"
              libelle="Ville"
              autoComplete="address-level2"
              required
              defaultValue={prefill.ville}
              erreur={erreurs.ville}
            />
          </div>
          <Champ
            nom="telephone"
            libelle="Téléphone de la boutique (facultatif)"
            type="tel"
            inputMode="tel"
            defaultValue={prefill.telephone}
            erreur={erreurs.telephone}
          />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="champ-description">Description (facultatif)</Label>
            <Textarea
              id="champ-description"
              name="description"
              maxLength={500}
              defaultValue={prefill.description}
              placeholder="Pain au levain, viennoiseries pur beurre…"
            />
            {erreurs.description ? (
              <p className="text-sm font-medium text-danger-text">{erreurs.description}</p>
            ) : null}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Champ
              nom="instagram"
              libelle="Instagram (facultatif)"
              placeholder="@maboulangerie"
              defaultValue={prefill.instagram}
              erreur={erreurs.instagram}
            />
            <Champ
              nom="siteWeb"
              libelle="Site web (facultatif)"
              type="url"
              placeholder="https://"
              defaultValue={prefill.siteWeb}
              erreur={erreurs.siteWeb}
            />
          </div>
          <BoutonEnvoi enCours={creationEnCours} libelleEnCours="Création de la boutique…">
            Créer ma boutique
          </BoutonEnvoi>
        </form>
      ) : null}
    </div>
  );
}

export function BoutonRelance() {
  const [etat, action, enCours] = useActionState(relancerDemandeEssai, ETAT_INITIAL);
  return (
    <form action={action} className="flex flex-col gap-3">
      <MessageFormulaire etat={etat} />
      <BoutonEnvoi enCours={enCours} libelleEnCours="Vérification…">
        Relancer la vérification
      </BoutonEnvoi>
    </form>
  );
}

export function FormulaireContestation() {
  const [etat, action, enCours] = useActionState(contesterDecision, ETAT_INITIAL);
  if (etat.statut === "succes") return <MessageFormulaire etat={etat} />;

  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <MessageFormulaire etat={etat} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="champ-message">Expliquez votre situation</Label>
        <Textarea
          id="champ-message"
          name="message"
          required
          minLength={10}
          maxLength={2000}
          defaultValue={etat.valeurs?.message}
          placeholder="Par exemple : nous avons repris la boutique en 2026, le SIRET a changé…"
        />
        {etat.erreurs?.message ? (
          <p className="text-sm font-medium text-danger-text">{etat.erreurs.message}</p>
        ) : null}
      </div>
      <BoutonEnvoi enCours={enCours}>Demander un nouvel examen</BoutonEnvoi>
    </form>
  );
}
