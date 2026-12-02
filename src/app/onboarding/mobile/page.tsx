import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { lireMobile } from "@/features/identite/telephone";
import { BarreEtapes } from "@/features/onboarding/etapes";
import { lireEtatOnboarding } from "@/features/onboarding/etat";
import { FormulaireMobile } from "@/features/onboarding/formulaires";

export default function PageMobile() {
  return (
    <>
      <BarreEtapes actuelle={1} />
      <header className="flex flex-col gap-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Vérifiez votre mobile</h1>
        <p className="text-text-muted">
          Votre email est confirmé. Il reste à vérifier votre numéro : nous vous envoyons un code à 6 chiffres.
        </p>
      </header>
      <Suspense fallback={<Skeleton className="h-48 w-full" />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  const { mobileVerifie, profil } = await lireEtatOnboarding();
  if (mobileVerifie) redirect("/onboarding/boulangerie");
  const mobile = profil?.phone ? lireMobile(profil.phone)?.national : undefined;
  return <FormulaireMobile mobileInitial={mobile ?? ""} />;
}
