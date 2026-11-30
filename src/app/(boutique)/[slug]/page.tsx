import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { lireBoutique } from "@/features/boutique/lecture";
import { CadreBoutique } from "@/features/boutique/ui/cadre";
import { Vitrine } from "@/features/boutique/ui/vitrine";

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const boutique = await lireBoutique(slug);
  if (!boutique) return { title: "Boutique introuvable" };
  return {
    title: `${boutique.nom} · Commande en ligne`,
    description: boutique.description || `Commandez chez ${boutique.nom} et retirez en boutique.`,
  };
}

export default function PageBoutique({ params }: PageProps<"/[slug]">) {
  return (
    <Suspense fallback={<Skeleton className="m-4 h-96" />}>
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: PageProps<"/[slug]">["params"] }) {
  const { slug } = await params;
  const boutique = await lireBoutique(slug);
  if (!boutique) notFound();

  return (
    <CadreBoutique boutique={boutique}>
      <Vitrine boutique={boutique} />
    </CadreBoutique>
  );
}
