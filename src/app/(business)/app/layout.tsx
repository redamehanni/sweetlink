import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Marque } from "@/components/brand/marque";
import { NavEspace } from "@/components/espace/nav-espace";
import { Button } from "@/components/ui/button";
import { deconnecter } from "@/features/auth/actions";
import { compterNouvelles, lireContexte } from "@/features/commandes/lecture";
import { VeilleCommandes } from "@/features/commandes/ui/veille";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Espace commerçant",
};

async function NavigationCommandes() {
  const nouvelles = await compterNouvelles();
  return <NavEspace nouvelles={nouvelles} />;
}

async function VeilleEspace() {
  const contexte = await lireContexte();
  if (!contexte) return null;
  return <VeilleCommandes businessId={contexte.entreprise.id} />;
}

export default function LayoutCommercant({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-6 px-4 pt-5 pb-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/app"
            aria-label="Sweet Link, accueil de l’espace commerçant"
            className="inline-flex min-h-11 items-center rounded-button"
          >
            <Marque taille="sm" />
          </Link>
          <form action={deconnecter} className="sm:hidden">
            <Button
              type="submit"
              variante="fantome"
              taille="sm"
              className="px-3 text-heading"
            >
              <LogOut aria-hidden className="size-4" />
              Se déconnecter
            </Button>
          </form>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <Suspense fallback={<NavEspace />}>
            <NavigationCommandes />
          </Suspense>
          <form action={deconnecter} className="hidden sm:block">
            <Button
              type="submit"
              variante="fantome"
              taille="sm"
              className="px-3 text-heading"
            >
              <LogOut aria-hidden className="size-4" />
              Se déconnecter
            </Button>
          </form>
        </div>
      </header>
      <Suspense fallback={null}>
        <VeilleEspace />
      </Suspense>
      {children}
    </main>
  );
}
