import { Card, CardText, CardTitle } from "@/components/ui/card";
import {
  BoutonSupprimerFermeture,
  BoutonSupprimerPlage,
  FormulaireFermeture,
  FormulairePlage,
  FormulaireReglages,
} from "@/features/horaires/formulaires";
import { JOURS_SEMAINE } from "@/features/horaires/constantes";
import type { DonneesHoraires } from "@/features/horaires/lecture";
import { formaterDateCivile, formaterHeureMurale, jourLocal } from "@/lib/dates";

export function PanneauHoraires({ donnees }: { donnees: DonneesHoraires }) {
  const { magasin, plages, fermetures, peutEcrire } = donnees;
  if (!magasin) {
    return (
      <Card>
        <CardText>Aucun établissement actif. Contactez le support.</CardText>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <CardTitle>Plages de retrait</CardTitle>
          <CardText>Les heures où vos clients peuvent venir chercher leur commande.</CardText>
        </div>
        <ul className="flex flex-col divide-y divide-border">
          {JOURS_SEMAINE.map((jour) => {
            const duJour = plages.filter((plage) => plage.weekday === jour.numero);
            return (
              <li key={jour.numero} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="w-24 font-medium text-heading">{jour.nom}</span>
                {duJour.length === 0 ? (
                  <span className="flex-1 text-sm text-text-muted">Pas de retrait</span>
                ) : (
                  <ul className="flex flex-1 flex-col gap-1">
                    {duJour.map((plage) => {
                      const libelle = `${formaterHeureMurale(plage.opens_at)} – ${formaterHeureMurale(plage.closes_at)}`;
                      return (
                        <li key={plage.id} className="flex items-center justify-between gap-2">
                          <span className="text-sm">{libelle}</span>
                          {peutEcrire ? <BoutonSupprimerPlage id={plage.id} libelle={`${jour.nom} ${libelle}`} /> : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        {peutEcrire ? (
          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <h3 className="text-lg text-heading">Ajouter une plage</h3>
            <FormulairePlage />
          </div>
        ) : null}
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <CardTitle>Créneaux</CardTitle>
          <CardText>
            Les plages sont découpées en créneaux. Le délai minimal laisse le temps de préparer ; la limite par créneau
            évite l’affluence au comptoir.
          </CardText>
        </div>
        {peutEcrire ? (
          <FormulaireReglages magasin={magasin} />
        ) : (
          <CardText>
            Créneaux de {magasin.slot_duration_min} minutes,{" "}
            {magasin.slot_capacity === null ? "sans limite" : `${magasin.slot_capacity} commandes au plus`}.
          </CardText>
        )}
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <CardTitle>Jours de fermeture</CardTitle>
          <CardText>Congés, jours fériés : aucun retrait n’est proposé ces jours-là.</CardText>
        </div>
        {fermetures.length > 0 ? (
          <ul className="flex flex-col divide-y divide-border">
            {fermetures.map((fermeture) => {
              const libelle = formaterDateCivile(fermeture.date);
              return (
                <li key={fermeture.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="text-sm">
                    <span className="font-medium text-heading">{libelle}</span>
                    {fermeture.kind === "custom_hours" && fermeture.opens_at && fermeture.closes_at
                      ? ` · retraits ${formaterHeureMurale(fermeture.opens_at)} – ${formaterHeureMurale(fermeture.closes_at)}`
                      : " · fermé"}
                    {fermeture.reason ? <span className="text-text-muted"> · {fermeture.reason}</span> : null}
                  </span>
                  {peutEcrire ? <BoutonSupprimerFermeture id={fermeture.id} libelle={libelle} /> : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <CardText>Aucune fermeture prévue.</CardText>
        )}
        {peutEcrire ? <FormulaireFermeture minimum={jourLocal(new Date())} /> : null}
      </Card>
    </div>
  );
}
