"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Fond de sélection qui glisse d'un élément `[data-selection]` à l'autre au survol,
 * au toucher et au focus clavier. `demo` le fait avancer seul tant que le groupe est
 * visible et que personne ne le manipule.
 */
export function GroupeSelection({
  children,
  className,
  defaut = null,
  demo = false,
  classeIndicateur,
}: {
  children: ReactNode;
  className?: string;
  defaut?: number | null;
  demo?: boolean;
  classeIndicateur?: string;
}) {
  const conteneur = useRef<HTMLDivElement>(null);
  const indicateur = useRef<HTMLDivElement>(null);
  const [actif, setActif] = useState<number | null>(defaut);
  const manipule = useRef(false);

  const elements = useCallback(
    () => [...(conteneur.current?.querySelectorAll<HTMLElement>("[data-selection]") ?? [])],
    [],
  );

  const placer = useCallback(() => {
    const boite = conteneur.current;
    const fond = indicateur.current;
    if (!boite || !fond) return;
    const liste = elements();
    liste.forEach((element, rang) => element.toggleAttribute("data-actif", rang === actif));
    const cible = actif === null ? undefined : liste[actif];
    if (!cible) {
      fond.removeAttribute("data-visible");
      return;
    }
    const origine = boite.getBoundingClientRect();
    const zone = cible.getBoundingClientRect();
    fond.style.width = `${zone.width}px`;
    fond.style.height = `${zone.height}px`;
    fond.style.transform = `translate3d(${zone.left - origine.left}px, ${zone.top - origine.top}px, 0)`;
    fond.setAttribute("data-visible", "");
  }, [actif, elements]);

  useLayoutEffect(placer, [placer]);

  useEffect(() => {
    const boite = conteneur.current;
    if (!boite) return;
    const observateur = new ResizeObserver(placer);
    observateur.observe(boite);
    return () => observateur.disconnect();
  }, [placer]);

  useEffect(() => {
    const boite = conteneur.current;
    if (!demo || !boite || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let minuterie: number | undefined;
    const visibilite = new IntersectionObserver(
      ([entree]) => {
        window.clearInterval(minuterie);
        if (!entree?.isIntersecting) return;
        minuterie = window.setInterval(() => {
          if (manipule.current) return;
          const total = elements().length;
          setActif((rang) => ((rang ?? -1) + 1) % total);
        }, 2600);
      },
      { threshold: 0.6 },
    );
    visibilite.observe(boite);
    return () => {
      window.clearInterval(minuterie);
      visibilite.disconnect();
    };
  }, [demo, elements]);

  const rangDe = (cible: EventTarget | null) => {
    const element = (cible as HTMLElement | null)?.closest?.("[data-selection]");
    return element ? elements().indexOf(element as HTMLElement) : -1;
  };

  return (
    <div
      ref={conteneur}
      className={cn("relative", className)}
      onPointerOver={(evenement) => {
        const rang = rangDe(evenement.target);
        if (rang < 0) return;
        manipule.current = true;
        setActif(rang);
      }}
      onPointerLeave={(evenement) => {
        if (evenement.pointerType === "touch") return;
        manipule.current = false;
        setActif(defaut);
      }}
      onFocus={(evenement) => {
        const rang = rangDe(evenement.target);
        if (rang < 0) return;
        manipule.current = true;
        setActif(rang);
      }}
      onBlur={(evenement) => {
        if (conteneur.current?.contains(evenement.relatedTarget as Node | null)) return;
        manipule.current = false;
        setActif(defaut);
      }}
    >
      <div ref={indicateur} aria-hidden className={cn("sl-acc-selection", classeIndicateur)} />
      {children}
    </div>
  );
}
