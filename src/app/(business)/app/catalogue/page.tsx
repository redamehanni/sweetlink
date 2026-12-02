import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ProductVisual } from "@/components/brand/product-visual";
import { Badge } from "@/components/ui/badge";
import { Card, CardText, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LIBELLES_SORTE,
  LIBELLES_STATUT,
  type StatutProduit,
} from "@/features/catalogue/constantes";
import {
  FormulaireCategorie,
  FormulaireImport,
  FormulaireNouveauProduit,
  FormulaireOrdre,
  FormulaireSupprimerCategorie,
} from "@/features/catalogue/formulaires";
import { lireCatalogue, urlMedia } from "@/features/catalogue/lecture";
import { formaterPrix } from "@/features/catalogue/prix";

export const metadata: Metadata = { title: "Catalogue · Sweet Link" };

export default function PageCatalogue() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Contenu />
    </Suspense>
  );
}

async function Contenu() {
  const catalogue = await lireCatalogue();
  if (!catalogue) redirect("/onboarding");

  const { categories, peutEcrire, nombreModeles } = catalogue;
  const produits = categories.reduce(
    (total, categorie) => total + categorie.products.length,
    0,
  );

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Catalogue</h1>
        <p className="max-w-2xl text-text-muted">
          {nombreModeles} produits types peuvent pré-remplir la boutique. Leurs
          prix sont des exemples : chacun reste en brouillon tant que vous ne
          confirmez pas le vôtre.
        </p>
      </header>

      {peutEcrire ? (
        <Card className="flex flex-col gap-3">
          <CardTitle>Catalogue d’exemple</CardTitle>
          <CardText>
            Pains, viennoiseries, pâtisseries, snacking, boissons, saisons et
            commandes spéciales.
          </CardText>
          <FormulaireImport dejaImporte={produits > 0} />
        </Card>
      ) : (
        <p className="text-sm text-text-muted">Consultation seule.</p>
      )}

      {categories.length === 0 ? (
        <Card>
          <CardTitle>Aucun produit</CardTitle>
          <CardText>
            Importez le catalogue d’exemple ou créez votre première catégorie.
          </CardText>
        </Card>
      ) : (
        categories.map((categorie) => (
          <section key={categorie.id} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[length:var(--text-h2)] text-heading">
                  {categorie.name}
                </h2>
                <Badge>{LIBELLES_SORTE[categorie.kind]}</Badge>
                {categorie.is_visible ? null : (
                  <Badge ton="indisponible">Masquée</Badge>
                )}
              </div>
              {peutEcrire ? (
                <div className="flex flex-wrap items-center gap-2">
                  <FormulaireOrdre
                    id={categorie.id}
                    cible="categorie"
                    nom={categorie.name}
                  />
                  <FormulaireSupprimerCategorie id={categorie.id} />
                </div>
              ) : null}
            </div>
            {categorie.products.length === 0 ? (
              <p className="text-sm text-text-muted">
                Aucun produit dans cette catégorie.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {categorie.products.map((produit) => {
                  const photo =
                    produit.product_images.find((image) => image.is_primary) ??
                    produit.product_images[0];
                  return (
                    <li key={produit.id}>
                      <Card className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 p-3 sm:grid-cols-[5rem_minmax(0,1fr)_auto]">
                        <ProductVisual
                          produit={{
                            illustrationId: produit.illustration_id,
                            categorieIllustrationId: categorie.illustration_id,
                            imageMode: produit.image_mode,
                            photoUrl: photo
                              ? urlMedia(photo.storage_path)
                              : null,
                          }}
                          mode="hybrid"
                          nom={produit.name}
                          className="w-[4.5rem] sm:w-20"
                        />
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <Link
                            href={`/app/catalogue/${produit.id}`}
                            className="font-display text-[1.05rem] leading-tight font-medium text-heading underline-offset-4 hover:underline"
                          >
                            {produit.name}
                          </Link>
                          <p className="font-medium text-price tabular-nums">
                            {formaterPrix(produit.base_price_cents)}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <Badge
                              ton={
                                produit.status === "active"
                                  ? "succes"
                                  : "neutre"
                              }
                            >
                              {LIBELLES_STATUT[produit.status as StatutProduit]}
                            </Badge>
                            {produit.needs_review ? (
                              <Badge ton="avertissement">
                                Prix à confirmer
                              </Badge>
                            ) : null}
                          </div>
                        </div>
                        {peutEcrire ? (
                          <FormulaireOrdre
                            id={produit.id}
                            cible="produit"
                            categorieId={categorie.id}
                            nom={produit.name}
                          />
                        ) : null}
                      </Card>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))
      )}

      {peutEcrire ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="flex flex-col gap-4">
            <CardTitle>Nouvelle catégorie</CardTitle>
            <FormulaireCategorie />
          </Card>
          {categories.length > 0 ? (
            <Card className="flex flex-col gap-4">
              <CardTitle>Nouveau produit</CardTitle>
              <FormulaireNouveauProduit
                categories={categories.map((categorie) => ({
                  id: categorie.id,
                  name: categorie.name,
                }))}
              />
            </Card>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
