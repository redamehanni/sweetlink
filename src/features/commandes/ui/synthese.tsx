import Link from "next/link";
import { formaterPrix } from "@/features/catalogue/prix";
import { lireSynthese } from "@/features/commandes/lecture";
import { cn } from "@/lib/cn";

function Indicateur({
  libelle,
  valeur,
  href,
  accent = false,
}: {
  libelle: string;
  valeur: string;
  href: string;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "sl-carte flex min-h-24 flex-col justify-end gap-1 p-3",
        accent && "ring-2 ring-primary",
      )}
    >
      <span className="text-sm font-medium text-text-muted">{libelle}</span>
      <span className="font-display text-3xl leading-none font-medium text-heading tabular-nums">{valeur}</span>
    </Link>
  );
}

export async function SyntheseJour() {
  const synthese = await lireSynthese();
  if (!synthese) return null;
  const vide = synthese.duJour === 0 && synthese.nouvelles === 0;

  return (
    <section aria-labelledby="titre-jour" className="flex flex-col gap-3">
      <h2 id="titre-jour" className="text-[length:var(--text-h2)] text-heading">
        Aujourd’hui
      </h2>
      {vide ? (
        <p className="sl-carte p-4 text-text-muted">Aucune commande à retirer aujourd’hui. Les nouvelles apparaîtront ici.</p>
      ) : null}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Indicateur libelle="Du jour" valeur={String(synthese.duJour)} href="/app/commandes" />
        <Indicateur
          libelle="Nouvelles"
          valeur={String(synthese.nouvelles)}
          href="/app/commandes?filtre=new"
          accent={synthese.nouvelles > 0}
        />
        <Indicateur libelle="À préparer" valeur={String(synthese.preparation)} href="/app/commandes?filtre=confirmed" />
        <Indicateur libelle="Prêtes" valeur={String(synthese.pretes)} href="/app/commandes?filtre=ready" />
        <Indicateur libelle="Récupérées" valeur={String(synthese.recuperees)} href="/app/commandes/historique?periode=jour" />
        <Indicateur libelle="À encaisser" valeur={formaterPrix(synthese.aEncaisser)} href="/app/commandes" />
      </div>
      <p className="text-sm text-text-muted">Les nouvelles comptent toutes les dates. « À encaisser » additionne les commandes du jour encore ouvertes. Le paiement se fait au retrait et n’est pas enregistré ici.</p>
    </section>
  );
}
