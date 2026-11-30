"use client";

import { useActionState } from "react";
import { BoutonEnvoi } from "@/components/formulaires/bouton-envoi";
import { Champ } from "@/components/formulaires/champ";
import { MessageFormulaire } from "@/components/formulaires/message";
import { Button } from "@/components/ui/button";
import { Label, Select } from "@/components/ui/input";
import {
  ajouterFermeture,
  ajouterPlage,
  enregistrerReglages,
  publierBoutique,
  supprimerFermeture,
  supprimerPlage,
  terminerEtapeHoraires,
} from "@/features/horaires/actions";
import { DELAIS_PREPARATION, DUREES_CRENEAU, JOURS_SEMAINE } from "@/features/horaires/constantes";
import { ETAT_INITIAL, type EtatFormulaire } from "@/lib/formulaire";

function valeur(etat: EtatFormulaire, champ: string, defaut: string) {
  return etat.valeurs?.[champ] ?? defaut;
}

export function FormulaireReglages({
  magasin,
}: {
  magasin: { slot_duration_min: number; slot_capacity: number | null; lead_time_min: number; max_days_ahead: number };
}) {
  const [etat, envoyer, enCours] = useActionState(enregistrerReglages, ETAT_INITIAL);
  return (
    <form action={envoyer} className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="reglage-duree">Durée d’un créneau</Label>
        <Select id="reglage-duree" name="duree" defaultValue={valeur(etat, "duree", String(magasin.slot_duration_min))}>
          {DUREES_CRENEAU.map((duree) => (
            <option key={duree} value={duree}>
              {duree} minutes
            </option>
          ))}
        </Select>
      </div>
      <Champ
        id="reglage-capacite"
        nom="capacite"
        libelle="Commandes par créneau"
        inputMode="numeric"
        defaultValue={valeur(etat, "capacite", magasin.slot_capacity === null ? "" : String(magasin.slot_capacity))}
        erreur={etat.erreurs?.capacite}
        aide="Laissez vide pour ne pas limiter."
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="reglage-delai">Délai minimal avant retrait</Label>
        <Select id="reglage-delai" name="delai" defaultValue={valeur(etat, "delai", String(magasin.lead_time_min))}>
          {DELAIS_PREPARATION.map((delai) => (
            <option key={delai.minutes} value={delai.minutes}>
              {delai.libelle}
            </option>
          ))}
        </Select>
      </div>
      <Champ
        id="reglage-horizon"
        nom="horizon"
        libelle="Réservation jusqu’à (jours)"
        type="number"
        min={1}
        max={60}
        defaultValue={valeur(etat, "horizon", String(magasin.max_days_ahead))}
        erreur={etat.erreurs?.horizon}
        aide="Aujourd’hui compris. 7 = une semaine."
      />
      <div className="sm:col-span-2">
        <BoutonEnvoi enCours={enCours}>Enregistrer les réglages</BoutonEnvoi>
      </div>
      <div className="sm:col-span-2">
        <MessageFormulaire etat={etat} />
      </div>
    </form>
  );
}

export function FormulairePlage() {
  const [etat, envoyer, enCours] = useActionState(ajouterPlage, ETAT_INITIAL);
  return (
    <form action={envoyer} className="flex flex-col gap-4">
      <fieldset key={etat.essai ?? 0} className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium text-heading">Jours</legend>
        <div className="flex flex-wrap gap-2">
          {JOURS_SEMAINE.map((jour) => (
            <label
              key={jour.numero}
              className="flex min-h-11 items-center gap-2 rounded-input border border-border bg-surface px-3 text-sm"
            >
              <input type="checkbox" name="jours" value={jour.numero} defaultChecked={jour.numero <= 6} className="size-4" />
              {jour.nom}
            </label>
          ))}
        </div>
        {etat.erreurs?.jours ? <p className="text-sm font-medium text-danger-text">{etat.erreurs.jours}</p> : null}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ
          id="plage-debut"
          nom="debut"
          libelle="Début des retraits"
          type="time"
          step={300}
          defaultValue={valeur(etat, "debut", "07:00")}
          erreur={etat.erreurs?.debut}
          required
        />
        <Champ
          id="plage-fin"
          nom="fin"
          libelle="Fin des retraits"
          type="time"
          step={300}
          defaultValue={valeur(etat, "fin", "13:00")}
          erreur={etat.erreurs?.fin}
          required
        />
      </div>
      <div>
        <BoutonEnvoi enCours={enCours}>Ajouter la plage</BoutonEnvoi>
      </div>
      <MessageFormulaire etat={etat} />
    </form>
  );
}

export function BoutonSupprimerPlage({ id, libelle }: { id: string; libelle: string }) {
  const [etat, envoyer, enCours] = useActionState(supprimerPlage, ETAT_INITIAL);
  return (
    <form action={envoyer} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variante="fantome" taille="sm" disabled={enCours} aria-label={`Retirer ${libelle}`}>
        Retirer
      </Button>
      {etat.statut === "erreur" ? <p className="text-xs text-danger-text">{etat.message}</p> : null}
    </form>
  );
}

export function FormulaireFermeture({ minimum }: { minimum: string }) {
  const [etat, envoyer, enCours] = useActionState(ajouterFermeture, ETAT_INITIAL);
  return (
    <form action={envoyer} className="grid gap-4 sm:grid-cols-2">
      <Champ
        key={`date-${etat.essai ?? 0}`}
        id="fermeture-date"
        nom="date"
        libelle="Jour fermé"
        type="date"
        min={minimum}
        defaultValue={valeur(etat, "date", "")}
        erreur={etat.erreurs?.date}
        required
      />
      <Champ
        key={`motif-${etat.essai ?? 0}`}
        id="fermeture-motif"
        nom="motif"
        libelle="Motif (facultatif)"
        maxLength={120}
        defaultValue={valeur(etat, "motif", "")}
        erreur={etat.erreurs?.motif}
        aide="Visible par vous seulement."
      />
      <div className="sm:col-span-2">
        <BoutonEnvoi enCours={enCours}>Fermer ce jour</BoutonEnvoi>
      </div>
      <div className="sm:col-span-2">
        <MessageFormulaire etat={etat} />
      </div>
    </form>
  );
}

export function BoutonSupprimerFermeture({ id, libelle }: { id: string; libelle: string }) {
  const [etat, envoyer, enCours] = useActionState(supprimerFermeture, ETAT_INITIAL);
  return (
    <form action={envoyer} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variante="fantome" taille="sm" disabled={enCours} aria-label={`Rouvrir le ${libelle}`}>
        Rouvrir
      </Button>
      {etat.statut === "erreur" ? <p className="text-xs text-danger-text">{etat.message}</p> : null}
    </form>
  );
}

export function FormulaireTerminerHoraires({ desactive }: { desactive: boolean }) {
  const [etat, envoyer, enCours] = useActionState(terminerEtapeHoraires, ETAT_INITIAL);
  return (
    <form action={envoyer} className="flex flex-col gap-3">
      <BoutonEnvoi enCours={enCours} desactive={desactive} libelleEnCours="Enregistrement…">
        Continuer : mise en ligne
      </BoutonEnvoi>
      <MessageFormulaire etat={etat} />
    </form>
  );
}

export function FormulairePublier({ desactive }: { desactive: boolean }) {
  const [etat, envoyer, enCours] = useActionState(publierBoutique, ETAT_INITIAL);
  return (
    <form action={envoyer} className="flex flex-col gap-3">
      <BoutonEnvoi enCours={enCours} desactive={desactive} libelleEnCours="Mise en ligne…">
        Mettre ma boutique en ligne
      </BoutonEnvoi>
      <MessageFormulaire etat={etat} />
    </form>
  );
}
