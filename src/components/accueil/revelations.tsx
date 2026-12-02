"use client";

import { useEffect } from "react";

/**
 * Fait apparaître les blocs `[data-revele]` au défilement. Seuls les blocs encore
 * hors écran au chargement sont masqués : sans JavaScript, tout reste visible.
 */
export function Revelations() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observateur = new IntersectionObserver(
      (entrees) => {
        for (const entree of entrees) {
          if (!entree.isIntersecting) continue;
          entree.target.classList.remove("sl-attend");
          entree.target.classList.add("sl-vu");
          observateur.unobserve(entree.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    for (const element of document.querySelectorAll<HTMLElement>("[data-revele]")) {
      if (element.getBoundingClientRect().top < window.innerHeight * 0.9) continue;
      element.classList.add("sl-attend");
      observateur.observe(element);
    }
    return () => observateur.disconnect();
  }, []);
  return null;
}
