import { Info } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductVisual } from "@/components/brand/product-visual";
import { Skeleton } from "@/components/ui/skeleton";
import { indexerProduits, lireBoutique } from "@/features/boutique/lecture";
import { BarrePanier } from "@/features/boutique/ui/barre-panier";
import { CadreBoutique } from "@/features/boutique/ui/cadre";
import { FicheProduit } from "@/features/boutique/ui/fiche-produit";
import {
  LIBELLES_ALLERGENES,
  type Allergene,
} from "@/features/catalogue/constantes";
import { formaterPrix } from "@/features/catalogue/prix";

type Proprietes = PageProps<"/[slug]/produit/[produit]">;

export async function generateMetadata({
  params,
}: Proprietes): Promise<Metadata> {
  const { slug, produit: id } = await params;
  const boutique = await lireBoutique(slug);
  const produit = boutique ? indexerProduits(boutique).get(id) : undefined;
  if (!boutique || !produit) return { title: "Produit introuvable" };
  return {
    title: `${produit.nom} · ${boutique.nom}`,
    description: produit.description || undefined,
  };
}

export default function PageProduitBoutique({ params }: Proprietes) {
  return (
    <Suspense fallback={<Skeleton className="m-4 h-96" />}>
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: Proprietes["params"] }) {
  const { slug, produit: id } = await params;
  const boutique = await lireBoutique(slug);
  if (!boutique) notFound();
  const index = indexerProduits(boutique);
  const produit = index.get(id);
  if (!produit) notFound();

  return (
    <CadreBoutique
      boutique={boutique}
      retour={{ href: `/${boutique.slug}`, libelle: "Tous les produits" }}
    >
      <article className="grid gap-6 md:grid-cols-2 md:gap-10">
        <div className="relative -mx-4 self-start overflow-hidden sm:mx-0 sm:rounded-card md:sticky md:top-6">
          <ProductVisual
            produit={{
              illustrationId: produit.illustrationId,
              categorieIllustrationId: produit.categorieIllustrationId,
              imageMode: produit.modeImage,
              photoUrl: produit.photoUrl,
            }}
            mode={boutique.config.displayMode}
            nom={produit.nom}
            tailles="(min-width: 768px) 480px, 100vw"
            prioritaire
            className="w-full"
          />
          {produit.enAvant ? (
            <span className="absolute top-3 left-4 rounded-[3px] bg-surface-raised/95 px-2 py-1 text-[0.65rem] font-semibold tracking-[0.12em] text-heading uppercase sm:left-3">
              Coup de cœur
            </span>
          ) : null}
        </div>
        <div className="flex flex-col gap-6">
          <header className="flex flex-col gap-3">
            <h1 className="text-[length:var(--text-h1)] leading-[1] text-on-bg">
              {produit.nom}
            </h1>
            <p className="text-xl text-on-bg tabular-nums">
              {formaterPrix(produit.prix)}
            </p>
            {produit.description ? (
              <p className="max-w-prose leading-relaxed text-on-bg-muted">
                {produit.description}
              </p>
            ) : null}
          </header>
          <section
            aria-labelledby="titre-allergenes"
            className="flex flex-col gap-1 border-y border-border py-4 text-sm"
          >
            <h2
              id="titre-allergenes"
              className="sl-surtitre flex items-center gap-1.5 font-sans"
            >
              <Info aria-hidden className="size-3.5" strokeWidth={1.75} />
              Allergènes
            </h2>
            <p>
              {`${
                produit.allergenes.length > 0
                  ? produit.allergenes
                      .map(
                        (allergene) =>
                          LIBELLES_ALLERGENES[allergene as Allergene] ??
                          allergene,
                      )
                      .join(", ")
                  : "Aucun déclaré"
              }.`}
            </p>
            {produit.noteAllergenes ? <p>{produit.noteAllergenes}</p> : null}
            <p className="text-text-muted">
              Pour toute question sur les allergènes, demandez à la boutique.
            </p>
          </section>
          <FicheProduit
            businessId={boutique.id}
            slug={boutique.slug}
            produit={produit}
          />
        </div>
      </article>
      <BarrePanier
        businessId={boutique.id}
        slug={boutique.slug}
        produits={[...index.values()]}
      />
    </CadreBoutique>
  );
}
