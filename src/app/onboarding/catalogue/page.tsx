import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardText, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FormulaireImport, FormulaireTerminerEtape } from "@/features/catalogue/formulaires";
import { lireCatalogue } from "@/features/catalogue/lecture";
import { BarreEtapes } from "@/features/onboarding/etapes";

export default function PageCatalogueOnboarding() {
  return (
    <>
      <BarreEtapes actuelle={3} />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  const catalogue = await lireCatalogue();
  if (!catalogue) redirect("/onboarding");
  if (catalogue.entreprise.onboarding_step >= 4) redirect("/onboarding");

  const produits = catalogue.categories.reduce((total, categorie) => total + categorie.products.length, 0);
  const aConfirmer = catalogue.categories.reduce(
    (total, categorie) => total + categorie.products.filter((produit) => produit.needs_review).length,
    0,
  );

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Votre catalogue</h1>
        <p className="text-text-muted">
          Partez du catalogue d’une boulangerie, ou créez vos produits un par un. Rien n’est en ligne tant que vous ne
          confirmez pas le prix.
        </p>
      </header>

      <Card className="flex flex-col gap-3">
        <CardTitle>Catalogue d’exemple</CardTitle>
        <CardText>
          {catalogue.nombreModeles} produits types, avec allergènes et quelques choix. Les prix affichés sont fictifs.
        </CardText>
        {catalogue.peutEcrire ? <FormulaireImport dejaImporte={produits > 0} /> : null}
        {produits > 0 ? (
          <Alert ton={aConfirmer > 0 ? "avertissement" : "succes"}>
            {produits} produit{produits > 1 ? "s" : ""} dans la boutique
            {aConfirmer > 0 ? `, dont ${aConfirmer} prix à confirmer` : ""}.
          </Alert>
        ) : null}
        <Button asChild variante="secondaire">
          <Link href="/app/catalogue">Modifier le catalogue</Link>
        </Button>
      </Card>

      <FormulaireTerminerEtape />
    </div>
  );
}
