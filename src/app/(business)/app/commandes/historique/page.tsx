import Link from "next/link";
import { Suspense } from "react";
import { CarteCommande } from "@/features/commandes/ui/carte-commande";
import { Filtres, Recherche } from "@/features/commandes/ui/filtres";
import { lireContexte, lireHistorique } from "@/features/commandes/lecture";
import { FILTRES_HISTORIQUE, filtreHistorique, periodeHistorique, PERIODES } from "@/features/commandes/statuts";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Historique · Sweet Link" };

export default function PageHistorique({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string; periode?: string; q?: string; page?: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Contenu searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string; periode?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const contexte = await lireContexte();
  if (!contexte) return null;
  const page = Number(params.page ?? "1");
  const index = Number.isInteger(page) && page > 0 ? page - 1 : 0;
  const choix = filtreHistorique(params.filtre);
  const periode = periodeHistorique(params.periode);
  const { commandes, total, pages } = await lireHistorique(params.filtre, params.periode, params.q, index);
  const lien = (numero: number) => {
    const valeurs = new URLSearchParams({ filtre: choix.id, periode: periode.id, page: String(numero) });
    if (params.q) valeurs.set("q", params.q);
    return `/app/commandes/historique?${valeurs.toString()}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Historique</h1>
        <Link href="/app/commandes" className="min-h-11 text-sm font-medium text-heading underline underline-offset-4">
          Commandes en cours
        </Link>
      </div>
      <Recherche action="/app/commandes/historique" valeur={params.q} />
      <Filtres
        base="/app/commandes/historique"
        actif={periode.id}
        filtres={[...PERIODES]}
        recherche={params.q}
        extra={{ filtre: choix.id }}
        cle="periode"
      />
      <Filtres
        base="/app/commandes/historique"
        actif={choix.id}
        filtres={FILTRES_HISTORIQUE}
        recherche={params.q}
        extra={{ periode: periode.id }}
      />
      <p className="text-sm text-text-muted">{total} commande{total > 1 ? "s" : ""}</p>
      {commandes.length === 0 ? (
        <p className="sl-carte p-4 text-text-muted">Aucune commande sur cette période.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {commandes.map((commande) => (
            <li key={commande.id}>
              <CarteCommande commande={commande} fuseau={contexte.fuseau} />
            </li>
          ))}
        </ul>
      )}
      {pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3">
          {index > 0 ? <Link href={lien(index)} className="min-h-11 font-medium text-heading underline">Page précédente</Link> : <span />}
          <span className="text-sm text-text-muted">Page {index + 1} sur {pages}</span>
          {index + 1 < pages ? <Link href={lien(index + 2)} className="min-h-11 font-medium text-heading underline">Page suivante</Link> : <span />}
        </nav>
      ) : null}
    </div>
  );
}
