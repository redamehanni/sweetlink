import { Decoration } from "@/components/brand/decoration";
import { CategoryNav } from "@/components/storefront/category-nav";
import { ProductCard } from "@/components/storefront/product-card";
import { ThemeRoot } from "@/components/storefront/theme-root";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { StorefrontConfig } from "@/themes/schema";
import { CATEGORIES_EXEMPLE, PRODUITS_EXEMPLE } from "./exemples";

const POSITIONS = ["right-4 top-4 rotate-12", "right-16 top-14 -rotate-12", "right-5 top-24 rotate-6", "right-28 top-3 -rotate-6"];

export function ApercuBoutique({
  config,
  nombreProduits = PRODUITS_EXEMPLE.length,
  className,
}: {
  config: StorefrontConfig;
  nombreProduits?: number;
  className?: string;
}) {
  const decorations = config.decorations.enabled ? config.decorations.items : [];
  const ornement = config.decorations.enabled ? config.decorations.titleOrnament : null;

  return (
    <ThemeRoot config={config} className={cn("@container relative overflow-hidden rounded-3xl", className)}>
      {decorations.map((id, index) => (
        <Decoration key={`${id}-${index}`} id={id} taille={34} className={cn("pointer-events-none absolute opacity-90", POSITIONS[index])} />
      ))}

      <div className="relative flex flex-col gap-4 p-4 @md:p-6">
        <header className="flex flex-col gap-3 pt-6">
          <div className="grid size-14 place-items-center rounded-full border-2 border-[var(--on-bg)] font-display text-xl text-on-bg">
            BE
          </div>
          <div className="flex items-center gap-2">
            <h2 className="text-[length:var(--text-h1)] leading-none text-on-bg">Boulangerie Exemple</h2>
            {ornement ? <Decoration id={ornement} taille={30} /> : null}
          </div>
          <p className="text-sm text-on-bg-muted">12 rue des Lilas, Lyon · Retrait dès 7 h</p>
          <div className="flex flex-wrap gap-2">
            <Badge>Ouvert</Badge>
            <Badge ton="succes">Créneau disponible à 8 h 15</Badge>
          </div>
        </header>

        <CategoryNav categories={CATEGORIES_EXEMPLE} active="viennoiseries" />

        <section className="flex flex-col gap-3">
          <h3 className="text-[length:var(--text-h2)] text-on-bg">Viennoiseries</h3>
          <div
            className={cn(
              "grid gap-3",
              config.layout === "list" ? "grid-cols-1" : "grid-cols-2 @2xl:grid-cols-3",
            )}
          >
            {PRODUITS_EXEMPLE.slice(0, nombreProduits).map((produit, rang) => (
              <ProductCard
                key={produit.id}
                nom={produit.nom}
                description={produit.description}
                prixCentimes={produit.prixCentimes}
                visuel={{ illustrationId: produit.illustrationId }}
                mode={config.displayMode}
                afficherDescription={config.showDescriptions}
                rang={rang}
                action={
                  <Button taille="sm" tabIndex={-1} aria-hidden="true">
                    Ajouter
                  </Button>
                }
              />
            ))}
          </div>
        </section>

        <div className="flex flex-wrap gap-2 pb-2">
          <Button tabIndex={-1} aria-hidden="true">
            Voir mon panier
          </Button>
          <Button variante="secondaire" tabIndex={-1} aria-hidden="true">
            Choisir un créneau
          </Button>
        </div>
      </div>
    </ThemeRoot>
  );
}
