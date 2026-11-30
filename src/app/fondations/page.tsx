import type { Metadata } from "next";
import { ApercuBoutique } from "@/components/fondations/apercu-boutique";
import { AtelierThemes } from "@/components/fondations/atelier-themes";
import { GalerieIllustrations } from "@/components/fondations/galerie-illustrations";
import { Alert } from "@/components/ui/alert";
import { listerThemes } from "@/themes/registry";
import { configParDefaut } from "@/themes/schema";

export const metadata: Metadata = {
  title: "Recette visuelle",
  robots: { index: false, follow: false },
};

export default function PageFondations() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-10">
      <header className="flex flex-col gap-3">
        <p className="text-sm tracking-wide text-price uppercase">Page interne</p>
        <h1 className="text-[length:var(--text-display)] leading-none">Recette visuelle</h1>
        <p className="max-w-2xl text-text-muted">
          Les six thèmes, les réglages du commerçant et la bibliothèque de stickers. Cette page sert à valider le
          rendu. Ce n’est ni la boutique publique ni l’éditeur commerçant.
        </p>
        <Alert ton="information" className="max-w-2xl">
          Aperçu fictif : la boutique, les produits et les prix sont des exemples. Les boutons ne déclenchent aucune
          action.
        </Alert>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="text-[length:var(--text-h1)]">Les six thèmes</h2>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {listerThemes().map((theme) => (
            <figure key={theme.id} className="flex flex-col gap-2">
              <ApercuBoutique config={configParDefaut(theme.id)} nombreProduits={2} />
              <figcaption className="text-sm text-text-muted">
                <span className="font-medium text-heading">{theme.name}</span> — {theme.description}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-[length:var(--text-h1)]">Atelier de personnalisation</h2>
        <p className="max-w-2xl text-text-muted">
          Chaque réglage passe par le schéma qui validera les préférences enregistrées en base. Seules des valeurs de
          listes fermées sont acceptées.
        </p>
        <AtelierThemes />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-[length:var(--text-h1)]">Bibliothèque de stickers</h2>
        <GalerieIllustrations />
      </section>
    </main>
  );
}
