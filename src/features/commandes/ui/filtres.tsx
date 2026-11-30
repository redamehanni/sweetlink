import Link from "next/link";
import { cn } from "@/lib/cn";

export function Filtres({
  base,
  actif,
  filtres,
  recherche,
  extra,
  cle = "filtre",
}: {
  base: string;
  actif: string;
  filtres: { id: string; libelle: string }[];
  recherche?: string;
  extra?: Record<string, string>;
  cle?: string;
}) {
  const params = (id: string) => {
    const valeurs = new URLSearchParams({ ...extra, [cle]: id });
    if (recherche) valeurs.set("q", recherche);
    return `${base}?${valeurs.toString()}`;
  };
  return (
    <nav aria-label="Filtres" className="flex max-w-full gap-2 overflow-x-auto pb-1">
      {filtres.map((filtre) => (
        <Link
          key={filtre.id}
          href={params(filtre.id)}
          aria-current={filtre.id === actif ? "page" : undefined}
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center rounded-full border-[1.5px] px-4 text-sm font-bold",
            filtre.id === actif
              ? "border-[color-mix(in_srgb,var(--primary)_60%,var(--heading))] bg-primary text-primary-fg"
              : "border-border-soft bg-surface-raised text-heading",
          )}
        >
          {filtre.libelle}
        </Link>
      ))}
    </nav>
  );
}

export function Recherche({ action, valeur, nom = "q" }: { action: string; valeur?: string; nom?: string }) {
  return (
    <form action={action} className="flex gap-2">
      <label className="sr-only" htmlFor={nom}>
        Rechercher une commande
      </label>
      <input
        id={nom}
        name={nom}
        defaultValue={valeur}
        placeholder="Numéro ou nom du client"
        className="min-h-12 w-full rounded-input border-[1.5px] border-border bg-surface-raised px-3 text-base text-heading"
      />
      <button type="submit" className="min-h-12 shrink-0 rounded-button bg-primary px-4 text-sm font-bold text-primary-fg">
        Chercher
      </button>
    </form>
  );
}
