import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { CHEMINS_ETAPES, lireEtatOnboarding } from "@/features/onboarding/etat";

export default function PageOnboarding() {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <Aiguillage />
    </Suspense>
  );
}

async function Aiguillage(): Promise<null> {
  const { etape } = await lireEtatOnboarding();
  redirect(CHEMINS_ETAPES[etape]);
}
