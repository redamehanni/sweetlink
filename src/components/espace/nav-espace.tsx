"use client";

import { BookOpen, Clock, House, ShoppingBag, Tag, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const LIENS: { href: string; libelle: string; icone: LucideIcon }[] = [
  { href: "/app", libelle: "Accueil", icone: House },
  { href: "/app/commandes", libelle: "Commandes", icone: ShoppingBag },
  { href: "/app/catalogue", libelle: "Catalogue", icone: BookOpen },
  { href: "/app/campagnes", libelle: "Offres", icone: Tag },
  { href: "/app/horaires", libelle: "Horaires", icone: Clock },
];

/** Onglets de carnet de l'espace commerçant. */
export function NavEspace({ nouvelles = 0 }: { nouvelles?: number }) {
  const chemin = usePathname();
  return (
    <nav aria-label="Espace commerçant" className="min-w-0 flex-1">
      <ul className="flex w-full gap-2 overflow-x-auto">
        {LIENS.map(({ href, libelle, icone: Icone }) => {
          const actif =
            href === "/app" ? chemin === "/app" : chemin.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={actif ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center justify-center gap-1.5 rounded-[12px] border-[1.5px] px-2 text-sm sm:gap-2 sm:px-4 font-bold transition-[transform,background-color,border-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                  actif
                    ? "-translate-y-0.5 border-[color-mix(in_srgb,var(--primary)_60%,var(--heading))] bg-primary text-primary-fg shadow-[0_3px_0_color-mix(in_srgb,var(--primary)_55%,var(--heading))]"
                    : "border-border-soft bg-surface-raised bg-[image:var(--sl-tex-ivoire)] bg-[length:480px] text-heading hover:border-border",
                )}
              >
                <Icone aria-hidden className="size-4 shrink-0" />
                {libelle}
                {href === "/app/commandes" && nouvelles > 0 ? (
                  <span className="grid min-w-5 place-items-center rounded-full bg-heading px-1 text-xs text-surface">{nouvelles}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
