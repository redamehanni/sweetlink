import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { BarreEtapes } from "@/features/onboarding/etapes";
import { lireEtatOnboarding } from "@/features/onboarding/etat";
import { FormulaireBoutique } from "@/features/onboarding/formulaires";

export default function PageBoulangerie() {
  return (
    <>
      <BarreEtapes actuelle={2} />
      <header className="flex flex-col gap-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Votre boulangerie</h1>
        <p className="text-text-muted">
          Saisissez votre SIRET : nous vérifions l’établissement auprès du répertoire Sirene de l’INSEE et
          pré-remplissons ce qui peut l’être.
        </p>
      </header>
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  const { mobileVerifie, entreprise } = await lireEtatOnboarding();
  if (!mobileVerifie) redirect("/onboarding/mobile");
  if (entreprise) redirect("/onboarding/essai");
  return <FormulaireBoutique />;
}
