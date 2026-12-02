"use client";

import { Download, Share2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

const sAbonner = () => () => {};

function partageDeFichiers(): boolean {
  if (typeof navigator.canShare !== "function") return false;
  const essai = new File([""], "visuel.png", { type: "image/png" });
  return navigator.canShare({ files: [essai] });
}

/** Story 1080×1920 de l’offre : aperçu, téléchargement et partage vers Instagram. */
export function VisuelOffre({ chemin, fichier, titre }: { chemin: string; fichier: string; titre: string }) {
  const source = `${chemin}/visuel`;
  const partageNatif = useSyncExternalStore(sAbonner, partageDeFichiers, () => false);
  const [etat, setEtat] = useState<"pret" | "indisponible" | "partage_impossible">("pret");

  async function partager() {
    try {
      const reponse = await fetch(source, { cache: "no-store" });
      if (!reponse.ok) {
        setEtat("indisponible");
        return;
      }
      const image = new File([await reponse.blob()], fichier, { type: "image/png" });
      await navigator.share({ files: [image], title: titre, url: `${window.location.origin}${chemin}` });
    } catch (erreur) {
      if (!(erreur instanceof DOMException && erreur.name === "AbortError")) setEtat("partage_impossible");
    }
  }

  if (etat === "indisponible") {
    return <p className="text-sm text-text-muted">Le visuel n’est plus disponible : l’offre est close ou complète.</p>;
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5">
      {/* eslint-disable-next-line @next/next/no-img-element -- PNG généré à la demande, sans optimisation d’image. */}
      <img
        src={source}
        alt={`Visuel de l’offre ${titre}`}
        width={1080}
        height={1920}
        onError={() => setEtat("indisponible")}
        className="aspect-[9/16] h-auto w-44 self-center rounded-card border-[1.5px] border-border-soft bg-surface object-cover sm:self-start"
      />
      <div className="flex flex-col gap-2">
        <p className="text-sm text-text-muted">
          Format story (1080 × 1920), prix et retrait repris de l’offre. Ajoutez le lien de l’offre en sticker sur votre
          story.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variante="secondaire" taille="sm">
            <a href={source} download={fichier}>
              <Download aria-hidden className="size-4" />
              Télécharger le visuel
            </a>
          </Button>
          {partageNatif ? (
            <Button variante="secondaire" taille="sm" onClick={partager}>
              <Share2 aria-hidden className="size-4" />
              Partager le visuel
            </Button>
          ) : null}
        </div>
        {etat === "partage_impossible" ? (
          <p role="alert" className="text-sm text-danger-text">
            Partage impossible. Téléchargez le visuel puis publiez-le depuis Instagram.
          </p>
        ) : null}
      </div>
    </div>
  );
}
