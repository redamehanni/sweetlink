import Link from "next/link";
import { Suspense } from "react";
import { CarteCommande } from "@/features/commandes/ui/carte-commande";
import { Filtres, Recherche } from "@/features/commandes/ui/filtres";
import { lireContexte, lireFile } from "@/features/commandes/lecture";
import { FILTRES_ACTIFS, filtreActif } from "@/features/commandes/statuts";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Commandes · Sweet Link" };

export default function PageCommandes({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string; q?: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Contenu searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({ searchParams }: { searchParams: Promise<{ filtre?: string; q?: string }> }) {
  const { filtre, q } = await searchParams;
  const contexte = await lireContexte();
  if (!contexte) return null;
  const choix = filtreActif(filtre);
  const commandes = await lireFile(filtre, q);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Commandes</h1>
        <Link href="/app/commandes/historique" className="min-h-11 text-sm font-medium text-heading underline underline-offset-4">
          Historique
        </Link>
      </div>
      <Recherche action="/app/commandes" valeur={q} />
      <Filtres base="/app/commandes" actif={choix.id} filtres={FILTRES_ACTIFS} recherche={q} />
      {commandes.length === 80 ? (
        <p className="text-sm text-text-muted">Les 80 retraits les plus proches sont affichés. Les commandes plus lointaines restent accessibles par la recherche.</p>
      ) : null}
      {commandes.length === 0 ? (
        <p className="sl-carte p-4 text-text-muted">Aucune commande dans cette liste.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {commandes.map((commande) => (
            <li key={commande.id}>
              <CarteCommande commande={commande} fuseau={contexte.fuseau} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
