import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { FormulaireTerminerHoraires } from "@/features/horaires/formulaires";
import { lireHoraires } from "@/features/horaires/lecture";
import { PanneauHoraires } from "@/features/horaires/panneau";
import { BarreEtapes } from "@/features/onboarding/etapes";

export default function PageHorairesOnboarding() {
  return (
    <>
      <BarreEtapes actuelle={4} />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  const donnees = await lireHoraires();
  if (!donnees) redirect("/onboarding");
  if (donnees.entreprise.onboarding_step !== 4) redirect("/onboarding");

  const pret = donnees.plages.length > 0;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Horaires de retrait</h1>
        <p className="text-text-muted">
          Indiquez quand vos clients peuvent passer. Ils choisiront un créneau dans ces plages au moment de commander.
        </p>
      </header>
      <PanneauHoraires donnees={donnees} />
      {!pret ? <Alert ton="information">Ajoutez au moins une plage de retrait pour continuer.</Alert> : null}
      {donnees.estProprietaire ? (
        <FormulaireTerminerHoraires desactive={!pret} />
      ) : (
        <Alert ton="information">Seul le propriétaire peut terminer cette étape.</Alert>
      )}
    </div>
  );
}
