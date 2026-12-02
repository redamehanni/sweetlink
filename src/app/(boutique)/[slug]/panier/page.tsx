import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { indexerProduits, lireBoutique } from "@/features/boutique/lecture";
import { lireOffresEnCours } from "@/features/boutique/offres";
import type { Boutique } from "@/features/boutique/types";
import { Caisse } from "@/features/boutique/ui/caisse";
import { CadreBoutique } from "@/features/boutique/ui/cadre";
import { grouperCreneaux, type Creneau } from "@/features/commande/creneaux";
import { creerClientPublic } from "@/lib/supabase/public";

export const metadata: Metadata = { title: "Panier", robots: { index: false, follow: false } };

export default function PagePanier({ params }: PageProps<"/[slug]/panier">) {
  return (
    <Suspense fallback={<Skeleton className="m-4 h-96" />}>
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: PageProps<"/[slug]/panier">["params"] }) {
  const { slug } = await params;
  const boutique = await lireBoutique(slug);
  if (!boutique) notFound();

  return (
    <CadreBoutique boutique={boutique} retour={{ href: `/${boutique.slug}`, libelle: "Continuer mes achats" }}>
      <div className="flex flex-col gap-2 pt-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-on-bg">Finaliser ma commande</h1>
        <p className="text-on-bg-muted">Retrait en boutique, paiement sur place.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <AvecCreneaux boutique={boutique} />
      </Suspense>
    </CadreBoutique>
  );
}

async function AvecCreneaux({ boutique }: { boutique: Boutique }) {
  await connection();
  if (!boutique.magasin || !boutique.paiementRetrait) {
    return <Alert ton="avertissement">Cette boutique ne prend pas de commande en ligne pour le moment.</Alert>;
  }

  const [{ data, error }, offres] = await Promise.all([
    creerClientPublic().rpc("creneaux_disponibles", { p_store: boutique.magasin.id }),
    lireOffresEnCours(boutique.id),
  ]);
  if (error) throw new Error("Lecture des créneaux impossible");
  const creneaux: Creneau[] = (data ?? []).map((ligne) => ({ debut: ligne.starts_at, fin: ligne.ends_at, restant: ligne.restant }));

  return (
    <Caisse
      businessId={boutique.id}
      slug={boutique.slug}
      produits={[...indexerProduits(boutique).values()]}
      jours={grouperCreneaux(creneaux, boutique.fuseau, new Date())}
      conditions={boutique.conditions}
      nomBoutique={boutique.nom}
      offres={offres}
      fuseau={boutique.fuseau}
    />
  );
}
