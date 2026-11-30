"use client";

import { useEffect, useRef } from "react";

type Widget = {
  render: (conteneur: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: Widget;
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let chargement: Promise<void> | null = null;

function chargerScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  chargement ??= new Promise((resolve, reject) => {
    const balise = document.createElement("script");
    balise.src = SCRIPT;
    balise.async = true;
    balise.onload = () => resolve();
    balise.onerror = () => {
      chargement = null;
      reject(new Error("Turnstile indisponible"));
    };
    document.head.appendChild(balise);
  });
  return chargement;
}

// Le widget ajoute au formulaire un champ caché « cf-turnstile-response ».
// « essai » change après chaque envoi : un jeton ne sert qu'une fois.
export function Turnstile({ essai = 0, surEtat }: { essai?: number; surEtat?: (pret: boolean) => void }) {
  const conteneur = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const rappel = useRef(surEtat);
  const cleSite = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    rappel.current = surEtat;
  }, [surEtat]);

  useEffect(() => {
    if (!cleSite) return;
    let actif = true;
    chargerScript()
      .then(() => {
        if (!actif || !conteneur.current || !window.turnstile || widget.current) return;
        widget.current = window.turnstile.render(conteneur.current, {
          sitekey: cleSite,
          language: "fr",
          theme: "light",
          callback: () => rappel.current?.(true),
          "expired-callback": () => rappel.current?.(false),
          "error-callback": () => rappel.current?.(false),
        });
      })
      .catch(() => rappel.current?.(false));

    return () => {
      actif = false;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [cleSite]);

  useEffect(() => {
    if (essai > 0 && widget.current && window.turnstile) {
      rappel.current?.(false);
      window.turnstile.reset(widget.current);
    }
  }, [essai]);

  if (!cleSite) {
    return <p className="text-sm text-danger-text">Protection anti-robot non configurée.</p>;
  }
  return <div ref={conteneur} className="min-h-[65px]" />;
}
