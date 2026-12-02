import { ChevronDown, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { CategoryNav } from "@/components/storefront/category-nav";
import { ProductCard } from "@/components/storefront/product-card";
import { Button } from "@/components/ui/button";
import type { Boutique } from "@/features/boutique/types";
import { BarrePanier } from "@/features/boutique/ui/barre-panier";
import { BoutonAjouter } from "@/features/boutique/ui/bouton-ajouter";
import { LogoBoutique } from "@/features/boutique/ui/cadre";
import { CLASSES_BOUTON_CARTE } from "@/features/boutique/ui/classes";
import { JOURS_SEMAINE } from "@/features/horaires/constantes";
import { cn } from "@/lib/cn";
import { formaterHeureMurale } from "@/lib/dates";

function resumerPlages(boutique: Boutique) {
  const plages = boutique.magasin?.plages ?? [];
  return JOURS_SEMAINE.map((jour) => ({
    nom: jour.nom,
    plages: plages
      .filter((plage) => plage.jour === jour.numero)
      .map(
        (plage) =>
          `${formaterHeureMurale(plage.debut)} – ${formaterHeureMurale(plage.fin)}`,
      ),
  }));
}

function Entete({ boutique, surtitre }: { boutique: Boutique; surtitre: string }) {
  const titre = (
    <h1
      id="nom-boutique"
      className={cn(
        "text-[length:var(--text-h1)] leading-[1.02]",
        !boutique.couvertureUrl && "text-ivoire",
      )}
    >
      {boutique.nom}
    </h1>
  );

  if (!boutique.couvertureUrl) {
    return (
      <div className="-mx-4 flex flex-col gap-3 bg-encre px-4 pt-10 pb-8 sm:mx-0 sm:rounded-card sm:px-8 sm:pt-14">
        <LogoBoutique boutique={boutique} taille={52} className="ring-1 ring-ivoire/30" />
        <p className="sl-surtitre text-ivoire/70">{surtitre}</p>
        {titre}
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="relative -mx-4 h-52 overflow-hidden sm:mx-0 sm:h-72 sm:rounded-card">
        <Image
          src={boutique.couvertureUrl}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 1024px, 100vw"
          className="object-cover"
        />
      </div>
      <LogoBoutique
        boutique={boutique}
        taille={60}
        className="relative z-[1] -mt-8 ml-1 ring-4 ring-bg sm:ml-6"
      />
      <div className="mt-4 flex flex-col gap-2 sm:px-6">
        <p className="sl-surtitre">{surtitre}</p>
        {titre}
      </div>
    </div>
  );
}

export function Vitrine({ boutique }: { boutique: Boutique }) {
  const { config, magasin } = boutique;
  const adresse = [
    magasin?.adresse,
    [magasin?.codePostal, magasin?.ville].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(", ");
  const surtitre = ["Commande en ligne", magasin?.ville]
    .filter(Boolean)
    .join(" · ");
  const produits = boutique.categories.flatMap(
    (categorie) => categorie.produits,
  );
  const rangs = new Map(
    produits.map((produit, index) => [produit.id, index + 1]),
  );

  return (
    <>
      <section aria-labelledby="nom-boutique" className="flex flex-col">
        <Entete boutique={boutique} surtitre={surtitre} />

        <div className="mt-4 flex flex-col gap-4 sm:px-6">
          {boutique.description ? (
            <p className="max-w-prose text-[0.98rem] leading-relaxed text-on-bg-muted">
              {boutique.description}
            </p>
          ) : null}
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-[0.88rem]">
            {adresse ? (
              <>
                <dt className="text-on-bg-muted">Retrait</dt>
                <dd className="text-on-bg">{adresse}</dd>
              </>
            ) : null}
            {boutique.paiementRetrait ? (
              <>
                <dt className="text-on-bg-muted">Paiement</dt>
                <dd className="text-on-bg">Sur place, au retrait</dd>
              </>
            ) : null}
            {boutique.instagram ? (
              <>
                <dt className="text-on-bg-muted">Instagram</dt>
                <dd>
                  <Link
                    href={`https://www.instagram.com/${encodeURIComponent(boutique.instagram)}/`}
                    className="-my-3 inline-flex min-h-11 items-center text-on-bg underline-offset-4 hover:underline"
                  >
                    @{boutique.instagram}
                  </Link>
                </dd>
              </>
            ) : null}
          </dl>
          <details className="group border-y border-border text-[0.9rem]">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
              Horaires de retrait
              <ChevronDown
                aria-hidden
                strokeWidth={1.5}
                className="ml-auto size-4 transition-transform group-open:rotate-180"
              />
            </summary>
            <ul className="flex flex-col pb-3">
              {resumerPlages(boutique).map((jour) => (
                <li
                  key={jour.nom}
                  className="flex min-h-8 items-center justify-between gap-4"
                >
                  <span>{jour.nom}</span>
                  <span
                    className={cn(
                      "tabular-nums",
                      jour.plages.length === 0 && "text-on-bg-muted",
                    )}
                  >
                    {jour.plages.length > 0
                      ? jour.plages.join(", ")
                      : "Fermé"}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </section>

      {boutique.categories.length === 0 ? (
        <div className="flex flex-col items-center gap-2 border-y border-border py-12 text-center">
          <p className="font-display text-3xl text-heading">
            La carte arrive bientôt
          </p>
          <p className="text-on-bg-muted">
            La boutique prépare ses produits. Revenez un peu plus tard.
          </p>
        </div>
      ) : (
        <>
          <h2 className="sr-only">Notre carte</h2>
          {boutique.categories.length > 1 ? (
            <CategoryNav
              suivre
              categories={boutique.categories.map((categorie) => ({
                id: categorie.id,
                label: categorie.nom,
              }))}
              active={boutique.categories[0].id}
              className="sticky top-0 z-10 -mb-2 border-b border-border bg-bg/95 backdrop-blur-sm"
            />
          ) : null}
          {boutique.categories.map((categorie) => (
            <section
              key={categorie.id}
              id={categorie.id}
              aria-labelledby={`titre-${categorie.id}`}
              className="flex scroll-mt-20 flex-col gap-4 pt-2"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3
                  id={`titre-${categorie.id}`}
                  className="text-[length:var(--text-h2)]"
                >
                  {categorie.nom}
                </h3>
                <span className="text-[0.8rem] text-on-bg-muted tabular-nums">
                  {categorie.produits.length} produit
                  {categorie.produits.length > 1 ? "s" : ""}
                </span>
              </div>
              <div
                className={cn(
                  "grid gap-3 sm:gap-5",
                  config.layout === "list"
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-2 md:grid-cols-3",
                )}
              >
                {categorie.produits.map((produit) => {
                  const href = `/${boutique.slug}/produit/${produit.id}`;
                  return (
                    <ProductCard
                      key={produit.id}
                      nom={produit.nom}
                      description={produit.description}
                      prixCentimes={produit.prix}
                      visuel={{
                        illustrationId: produit.illustrationId,
                        categorieIllustrationId:
                          produit.categorieIllustrationId,
                        imageMode: produit.modeImage,
                        photoUrl: produit.photoUrl,
                      }}
                      mode={config.displayMode}
                      afficherDescription={config.showDescriptions}
                      rang={rangs.get(produit.id) ?? 0}
                      lien={href}
                      coupDeCoeur={produit.enAvant}
                      action={
                        produit.options.length > 0 ? (
                          <Button
                            asChild
                            variante="fantome"
                            className={CLASSES_BOUTON_CARTE}
                          >
                            <Link
                              href={href}
                              aria-label={`Choisir les options de ${produit.nom}`}
                            >
                              <Plus
                                aria-hidden
                                className="size-4"
                                strokeWidth={1.75}
                              />
                            </Link>
                          </Button>
                        ) : (
                          <BoutonAjouter
                            businessId={boutique.id}
                            produitId={produit.id}
                            nom={produit.nom}
                          />
                        )
                      }
                    />
                  );
                })}
              </div>
            </section>
          ))}
        </>
      )}

      <BarrePanier
        businessId={boutique.id}
        slug={boutique.slug}
        produits={produits}
      />
    </>
  );
}
