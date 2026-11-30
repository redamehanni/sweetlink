"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export type CategorieNav = { id: string; label: string; icone?: string | null };

/** Catégories illustrées ; la catégorie lue à l'écran reste surlignée. */
export function CategoryNav({
  categories,
  active,
  className,
  suivre = false,
}: {
  categories: CategorieNav[];
  active: string;
  className?: string;
  suivre?: boolean;
}) {
  const [courante, setCourante] = useState(active);
  const liste = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!suivre) return;
    const sections = categories
      .map((categorie) => document.getElementById(categorie.id))
      .filter((section): section is HTMLElement => section !== null);
    const observateur = new IntersectionObserver(
      (entrees) => {
        const visible = entrees.filter((entree) => entree.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setCourante(visible.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    sections.forEach((section) => observateur.observe(section));
    return () => observateur.disconnect();
  }, [categories, suivre]);

  useEffect(() => {
    const conteneur = liste.current?.parentElement;
    const lien = liste.current?.querySelector<HTMLElement>(`[data-categorie="${CSS.escape(courante)}"]`);
    if (!conteneur || !lien) return;
    const debut = lien.getBoundingClientRect().left - conteneur.getBoundingClientRect().left + conteneur.scrollLeft;
    const fin = debut + lien.offsetWidth;
    if (debut < conteneur.scrollLeft || fin > conteneur.scrollLeft + conteneur.clientWidth) {
      conteneur.scrollTo({ left: Math.max(0, debut - 16) });
    }
  }, [courante]);

  return (
    <nav aria-label="Catégories" className={cn("-mx-4 overflow-x-auto px-4 [scrollbar-width:none]", className)}>
      <ul ref={liste} className="flex w-max gap-2 py-2.5">
        {categories.map((categorie) => (
          <li key={categorie.id}>
            <a
              href={`#${categorie.id}`}
              data-categorie={categorie.id}
              className="sl-nav-item"
              aria-current={categorie.id === courante ? "true" : undefined}
              onClick={() => setCourante(categorie.id)}
            >
              {categorie.icone ? (
                <Image src={categorie.icone} alt="" width={44} height={44} className="sl-nav-icone" />
              ) : null}
              {categorie.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
