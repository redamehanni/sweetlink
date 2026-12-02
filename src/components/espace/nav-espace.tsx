"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const LIENS: { href: string; libelle: string }[] = [
  { href: "/app", libelle: "Accueil" },
  { href: "/app/commandes", libelle: "Commandes" },
  { href: "/app/catalogue", libelle: "Catalogue" },
  { href: "/app/campagnes", libelle: "Offres" },
  { href: "/app/horaires", libelle: "Horaires" },
];

/** Onglets de l'espace commerçant : texte, trait fin sous l'onglet actif. */
export function NavEspace({ nouvelles = 0 }: { nouvelles?: number }) {
  const chemin = usePathname();
  return (
    <nav aria-label="Espace commerçant" className="-mx-4 min-w-0 overflow-x-auto px-4 [scrollbar-width:none]">
      <ul className="flex w-max gap-6 border-b border-border sm:w-full">
        {LIENS.map(({ href, libelle }) => {
          const actif =
            href === "/app" ? chemin === "/app" : chemin.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={actif ? "page" : undefined}
                className={cn(
                  "relative -mb-px flex min-h-12 items-center gap-2 border-b text-[0.95rem] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                  actif
                    ? "border-accent font-medium text-heading"
                    : "border-transparent text-text-muted hover:text-heading",
                )}
              >
                {libelle}
                {href === "/app/commandes" && nouvelles > 0 ? (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[0.7rem] font-semibold text-ivoire tabular-nums">
                    {nouvelles}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
