"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Rangée de cartes défilante, avec flèches précédent / suivant. */
export function Carrousel({
  children,
  libelle,
  className,
}: {
  children: ReactNode;
  libelle: string;
  className?: string;
}) {
  const piste = useRef<HTMLUListElement>(null);
  const [bords, setBords] = useState({ debut: true, fin: false });

  const mesurer = useCallback(() => {
    const element = piste.current;
    if (!element) return;
    setBords({
      debut: element.scrollLeft <= 4,
      fin: element.scrollLeft + element.clientWidth >= element.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const element = piste.current;
    if (!element) return;
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(element);
    return () => observateur.disconnect();
  }, [mesurer]);

  const defiler = (sens: 1 | -1) => {
    const element = piste.current;
    const carte = element?.firstElementChild as HTMLElement | null;
    if (!element || !carte) return;
    const ecart = parseFloat(getComputedStyle(element).columnGap) || 0;
    element.scrollBy({
      left: sens * (carte.offsetWidth + ecart),
      behavior: "smooth",
    });
  };

  const fleche =
    "sl-acc-focus grid size-11 place-items-center rounded-full border border-[#ecc4cc] bg-blanc-chaud/90 text-chocolat shadow-[0_8px_18px_-12px_rgb(73_51_47/0.5)] transition-[transform,background-color,opacity] duration-300 hover:bg-rose-clair active:scale-95 disabled:pointer-events-none disabled:opacity-35";

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex justify-end gap-2" aria-hidden={bords.debut && bords.fin}>
        <button
          type="button"
          className={fleche}
          onClick={() => defiler(-1)}
          disabled={bords.debut}
          aria-label="Cartes précédentes"
        >
          <ChevronLeft aria-hidden className="size-5" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className={fleche}
          onClick={() => defiler(1)}
          disabled={bords.fin}
          aria-label="Cartes suivantes"
        >
          <ChevronRight aria-hidden className="size-5" strokeWidth={1.75} />
        </button>
      </div>
      <ul
        ref={piste}
        aria-label={libelle}
        onScroll={mesurer}
        className="sl-acc-defile -mx-4 -my-8 flex scroll-px-4 gap-4 overflow-x-auto px-4 py-8 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-1 lg:px-1"
      >
        {children}
      </ul>
    </div>
  );
}
