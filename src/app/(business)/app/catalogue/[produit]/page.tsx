import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ProductVisual } from "@/components/brand/product-visual";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardText, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LIBELLES_ALLERGENES,
  LIBELLES_OPTION,
  type Allergene,
  type ModeImage,
  type StatutProduit,
  type TypeOption,
} from "@/features/catalogue/constantes";
import {
  FormulaireOption,
  FormulairePhoto,
  FormulairePhotoActions,
  FormulaireProduit,
  FormulaireSupprimerOption,
  FormulaireSupprimerProduit,
  FormulaireSupprimerValeur,
  FormulaireValeur,
} from "@/features/catalogue/formulaires";
import { lireProduit, urlMedia } from "@/features/catalogue/lecture";
import { formaterPrix } from "@/features/catalogue/prix";

export const metadata: Metadata = { title: "Produit · Sweet Link" };

export default function PageProduit({
  params,
}: PageProps<"/app/catalogue/[produit]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({
  params,
}: {
  params: PageProps<"/app/catalogue/[produit]">["params"];
}) {
  const { produit: identifiant } = await params;
  if (!z.uuid().safeParse(identifiant).success) notFound();

  const page = await lireProduit(identifiant);
  if (!page) redirect("/onboarding");
  if (!page.produit) notFound();

  const { produit, categories, peutEcrire } = page;
  const categorie = categories.find((item) => item.id === produit.category_id);
  const photo =
    produit.product_images.find((image) => image.is_primary) ??
    produit.product_images[0];

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/app/catalogue"
        className="text-sm text-text-muted underline underline-offset-4"
      >
        Retour au catalogue
      </Link>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <ProductVisual
          produit={{
            illustrationId: produit.illustration_id,
            categorieIllustrationId: categorie?.illustration_id,
            imageMode: produit.image_mode,
            photoUrl: photo ? urlMedia(photo.storage_path) : null,
          }}
          mode="hybrid"
          nom={produit.name}
          className="w-full sm:w-40"
        />
        <div className="flex flex-col gap-2">
          <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">{produit.name}</h1>
          <p className="text-lg text-heading">
            {formaterPrix(produit.base_price_cents)}
          </p>
          {produit.needs_review ? (
            <Alert ton="avertissement">
              Ce prix vient du catalogue d’exemple. Confirmez-le avant de mettre
              le produit en ligne.
            </Alert>
          ) : null}
        </div>
      </header>

      <Card>
        {peutEcrire ? (
          <FormulaireProduit
            key={`${produit.status}-${produit.base_price_cents}-${produit.needs_review}`}
            produit={{
              id: produit.id,
              name: produit.name,
              description: produit.description,
              base_price_cents: produit.base_price_cents,
              category_id: produit.category_id,
              status: produit.status as StatutProduit,
              needs_review: produit.needs_review,
              illustration_id: produit.illustration_id,
              image_mode: produit.image_mode as ModeImage,
              allergens: produit.allergens,
              allergen_note: produit.allergen_note,
              max_per_order: produit.max_per_order,
              quota_jour: produit.product_store_availability[0]?.daily_quota ?? null,
              is_featured: produit.is_featured,
            }}
            categories={categories.map((item) => ({
              id: item.id,
              name: item.name,
            }))}
          />
        ) : (
          <div className="flex flex-col gap-2 text-sm">
            <p>{produit.description || "Pas de description."}</p>
            <p>
              Allergènes :{" "}
              {produit.allergens.length > 0
                ? produit.allergens
                    .map(
                      (allergene) =>
                        LIBELLES_ALLERGENES[allergene as Allergene] ??
                        allergene,
                    )
                    .join(", ")
                : "aucun renseigné"}
            </p>
          </div>
        )}
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-[length:var(--text-h2)] text-heading">Choix</h2>
        {produit.product_options.length === 0 ? (
          <p className="text-sm text-text-muted">
            Aucun choix pour ce produit.
          </p>
        ) : null}
        {produit.product_options.map((option) => (
          <Card key={option.id} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-xl">
                {option.name}{" "}
                <Badge>
                  {LIBELLES_OPTION[option.option_type as TypeOption]}
                </Badge>
              </CardTitle>
              {peutEcrire ? (
                <FormulaireSupprimerOption
                  id={option.id}
                  produitId={produit.id}
                />
              ) : null}
            </div>
            {option.is_required ? <CardText>Obligatoire</CardText> : null}
            {option.option_type === "text" ? (
              <CardText>
                {option.max_length
                  ? `${option.max_length} caractères maximum.`
                  : "Texte libre."}
              </CardText>
            ) : (
              <ul className="flex flex-col gap-2">
                {option.product_option_values.map((valeur) => (
                  <li
                    key={valeur.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <span>
                      {valeur.label}
                      {valeur.price_delta_cents !== 0
                        ? ` (${valeur.price_delta_cents > 0 ? "+" : ""}${formaterPrix(valeur.price_delta_cents)})`
                        : ""}
                    </span>
                    {peutEcrire ? (
                      <FormulaireSupprimerValeur
                        id={valeur.id}
                        produitId={produit.id}
                      />
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {peutEcrire && option.option_type !== "text" ? (
              <FormulaireValeur optionId={option.id} produitId={produit.id} />
            ) : null}
          </Card>
        ))}
        {peutEcrire ? (
          <Card>
            <CardTitle className="mb-4 text-xl">Ajouter un choix</CardTitle>
            <FormulaireOption produitId={produit.id} />
          </Card>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[length:var(--text-h2)] text-heading">Photos</h2>
        {produit.product_images.length === 0 ? (
          <p className="text-sm text-text-muted">
            Aucune photo. L’illustration reste affichée.
          </p>
        ) : null}
        <ul className="grid gap-3 sm:grid-cols-2">
          {produit.product_images.map((image) => (
            <li key={image.id}>
              <Card className="flex flex-col gap-3">
                <ProductVisual
                  produit={{
                    illustrationId: produit.illustration_id,
                    imageMode: "photo",
                    photoUrl: urlMedia(image.storage_path),
                  }}
                  mode="photos"
                  nom={image.alt ?? produit.name}
                />
                {image.is_primary ? (
                  <Badge ton="succes">Photo principale</Badge>
                ) : null}
                {peutEcrire ? (
                  <FormulairePhotoActions
                    imageId={image.id}
                    produitId={produit.id}
                    principale={image.is_primary}
                  />
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
        {peutEcrire ? (
          <Card>
            <FormulairePhoto produitId={produit.id} />
          </Card>
        ) : null}
      </section>

      {peutEcrire && produit.status !== "active" ? (
        <FormulaireSupprimerProduit id={produit.id} />
      ) : null}
    </div>
  );
}
