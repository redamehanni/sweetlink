import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  estIntention,
  INTENTIONS,
  saisieParDefaut,
} from "@/features/campagnes/intentions";
import { lireCampagnes, lireProduitsOffre } from "@/features/campagnes/lecture";
import { FormulaireCampagne } from "@/features/campagnes/ui/formulaire-campagne";
import { jourLocal } from "@/lib/dates";

export const metadata: Metadata = { title: "Nouvelle offre · Sweet Link" };

export default function PageNouvelleCampagne({
  searchParams,
}: {
  searchParams: Promise<{ intention?: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Contenu searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({ searchParams }: { searchParams: Promise<{ intention?: string }> }) {
  const { intention } = await searchParams;
  if (!estIntention(intention)) redirect("/app/campagnes");

  const [espace, lecture] = await Promise.all([lireCampagnes(), lireProduitsOffre()]);
  if (!espace || !lecture) redirect("/onboarding");
  if (!espace.peutEcrire) redirect("/app/campagnes");

  const maintenant = new Date();
  const { libelle, resume, reduction } = INTENTIONS[intention];

  return (
    <div className="flex flex-col gap-5">
      <Link href="/app/campagnes" className="inline-flex min-h-11 items-center text-sm font-medium text-heading">
        ← Offres
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">{libelle}</h1>
        <p className="text-text-muted">{resume}</p>
      </header>
      {!espace.droit ? (
        <Alert ton="information">
          Vous pouvez préparer un brouillon. La publication demande l’essai ou une formule Solo ou Multi.
        </Alert>
      ) : null}
      <FormulaireCampagne
        intention={intention}
        produits={lecture.produits}
        aujourdhui={jourLocal(maintenant, lecture.fuseau)}
        peutPublier={espace.droit}
        valeurs={{
          id: "",
          nom: libelle,
          description: "",
          saisie: saisieParDefaut(intention, maintenant, lecture.fuseau),
          limite: intention === "first_buyers" ? "10" : "",
          reduction,
          articles: {},
        }}
      />
    </div>
  );
}
