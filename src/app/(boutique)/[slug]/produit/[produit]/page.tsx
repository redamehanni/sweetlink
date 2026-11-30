import { Info } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductVisual } from "@/components/brand/product-visual";
import { Ruban } from "@/components/ui/ruban";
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
        <div className="sl-carte sl-coupe-main relative mx-auto w-full max-w-[16.5rem] self-start p-2.5 sm:max-w-md sm:p-3 md:sticky md:top-6">
          <Ruban position="haut-centre" className="w-24" />
          <ProductVisual
            produit={{
              illustrationId: produit.illustrationId,
              categorieIllustrationId: produit.categorieIllustrationId,
              imageMode: produit.modeImage,
              photoUrl: produit.photoUrl,
            }}
            mode={boutique.config.displayMode}
            nom={produit.nom}
            tailles="(min-width: 640px) 448px, 264px"
            prioritaire
            className="w-full"
          />
          {produit.enAvant ? (
            <span className="sl-etiquette absolute top-6 -left-1.5 shadow-sm">
              Coup de cœur
            </span>
          ) : null}
        </div>
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-2">
            <h1 className="text-[length:var(--text-h1)] leading-[0.95] text-on-bg">
              {produit.nom}
            </h1>
            <p className="text-2xl font-extrabold text-on-bg tabular-nums">
              {formaterPrix(produit.prix)}
            </p>
            {produit.description ? (
              <p className="leading-relaxed text-on-bg-muted">
                {produit.description}
              </p>
            ) : null}
          </header>
          <section
            aria-labelledby="titre-allergenes"
            className="sl-encart flex flex-col gap-1 px-4 py-3 text-sm"
          >
            <h2
              id="titre-allergenes"
              className="flex items-center gap-1.5 font-sans text-sm font-extrabold tracking-normal normal-case text-heading"
            >
              <Info aria-hidden className="size-4" />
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
