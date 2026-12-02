import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { lireHoraires } from "@/features/horaires/lecture";
import { PanneauHoraires } from "@/features/horaires/panneau";

export default function PageHoraires() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Contenu />
    </Suspense>
  );
}

async function Contenu() {
  const donnees = await lireHoraires();
  if (!donnees) redirect("/onboarding");

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">
          Horaires et retraits
        </h1>
        <p className="text-text-muted">
          Ces réglages s’appliquent aux prochaines commandes. Une commande
          passée garde son créneau.
        </p>
      </header>
      <PanneauHoraires donnees={donnees} />
    </div>
  );
}
