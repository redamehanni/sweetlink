"use client";

import { Check, Copy, Share2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

const sAbonner = () => () => {};

/** Lien public de l’offre, à coller en story ou en bio. */
export function PartageOffre({ chemin, titre }: { chemin: string; titre: string }) {
  const origine = useSyncExternalStore(sAbonner, () => window.location.origin, () => "");
  const partageNatif = useSyncExternalStore(sAbonner, () => typeof navigator.share === "function", () => false);
  const [copie, setCopie] = useState(false);
  const lien = `${origine}${chemin}`;

  async function copier() {
    try {
      await navigator.clipboard.writeText(lien);
      setCopie(true);
      setTimeout(() => setCopie(false), 2500);
    } catch {
      setCopie(false);
    }
  }

  async function partager() {
    try {
      await navigator.share({ title: titre, url: lien });
    } catch {
      // Partage annulé par l’utilisateur.
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="rounded-input border-[1.5px] border-border-soft bg-surface px-3 py-2.5 text-sm break-all text-heading">{lien || chemin}</p>
      <div className="flex flex-wrap gap-2">
        <Button variante="secondaire" taille="sm" onClick={copier}>
          {copie ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
          {copie ? "Lien copié" : "Copier le lien"}
        </Button>
        {partageNatif ? (
          <Button variante="secondaire" taille="sm" onClick={partager}>
            <Share2 aria-hidden className="size-4" />
            Partager
          </Button>
        ) : null}
      </div>
      <span aria-live="polite" className="sr-only">
        {copie ? "Lien copié" : ""}
      </span>
    </div>
  );
}
