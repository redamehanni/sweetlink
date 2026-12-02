import { ChevronDown, Clock, MapPin, Plus, Wallet } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Decoration } from "@/components/brand/decoration";
import { Note } from "@/components/brand/note";
import { Bandeau, CoeurTrait } from "@/components/brand/scrap";
import { CategoryNav } from "@/components/storefront/category-nav";
import { ProductCard } from "@/components/storefront/product-card";
import { Button } from "@/components/ui/button";
import { Ruban } from "@/components/ui/ruban";
import type { Boutique, CategorieVitrine } from "@/features/boutique/types";
import { BarrePanier } from "@/features/boutique/ui/barre-panier";
import {
  BoutonAjouter,
  CLASSES_BOUTON_CARTE,
} from "@/features/boutique/ui/bouton-ajouter";
import { LogoBoutique } from "@/features/boutique/ui/cadre";
import { JOURS_SEMAINE } from "@/features/horaires/constantes";
import { resolveProductVisual } from "@/illustrations/resolve-visual";
import { trouverIllustration } from "@/illustrations/registry";
import { cn } from "@/lib/cn";
import { formaterHeureMurale } from "@/lib/dates";
import { resolveTheme } from "@/themes/resolve";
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

function iconeCategorie(categorie: CategorieVitrine) {
  const choisie = trouverIllustration(categorie.illustrationId);
  if (choisie) return choisie.src;
  const premier = categorie.produits[0];
  const visuel = resolveProductVisual(
    {
      illustrationId: premier?.illustrationId,
      categorieIllustrationId: premier?.categorieIllustrationId,
    },
    "illustrations",
  );
  return visuel.type === "illustration" ? visuel.illustration.src : null;
}

/** Quatre visuels du catalogue pour composer le collage quand la boutique n'a pas de bannière. */
function stickersDuCollage(boutique: Boutique) {
  const vus = new Set<string>();
  const sources: string[] = [];
  for (const produit of boutique.categories.flatMap(
    (categorie) => categorie.produits,
  )) {
    const visuel = resolveProductVisual(
      {
        illustrationId: produit.illustrationId,
        categorieIllustrationId: produit.categorieIllustrationId,
      },
      "illustrations",
    );
    if (visuel.type !== "illustration" || vus.has(visuel.illustration.id))
      continue;
    vus.add(visuel.illustration.id);
    sources.push(visuel.illustration.src);
    if (sources.length === 4) break;
  }
  return sources;
}

const POSES_COLLAGE = [
  "left-[6%] top-[12%] w-[24%] max-w-32 -rotate-[9deg]",
  "right-[8%] top-[6%] w-[22%] max-w-28 rotate-[8deg]",
  "left-[34%] top-[26%] w-[20%] max-w-24 rotate-[3deg]",
  "right-[33%] top-[2%] w-[16%] max-w-20 -rotate-[6deg]",
];

function Banniere({ boutique }: { boutique: Boutique }) {
  const collage = boutique.couvertureUrl ? [] : stickersDuCollage(boutique);
  return (
    <div className="relative">
      <div
        className={cn(
          "sl-dechire relative h-44 overflow-hidden sm:h-64 sm:rounded-t-[var(--sl-radius-card)]",
          !boutique.couvertureUrl && "sl-papier-kraft",
        )}
      >
        {boutique.couvertureUrl ? (
          <Image
            src={boutique.couvertureUrl}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 1024px, 100vw"
            className="object-cover"
          />
        ) : (
          <>
            <span
              aria-hidden
              className="absolute -top-16 -left-10 size-56 bg-[image:var(--sl-lavis-rose)] bg-contain bg-no-repeat opacity-80"
            />
            {collage.map((src, index) => (
              <Image
                key={src}
                src={src}
                alt=""
                width={160}
                height={160}
                priority={index < 2}
                style={{ height: "auto" }}
                className={cn(
                  "sl-sticker pointer-events-none absolute",
                  POSES_COLLAGE[index],
                )}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

export function Vitrine({ boutique }: { boutique: Boutique }) {
  const { config, magasin } = boutique;
  const { theme } = resolveTheme(config);
  const adresse = [
    magasin?.adresse,
    [magasin?.codePostal, magasin?.ville].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(", ");
  const produits = boutique.categories.flatMap(
    (categorie) => categorie.produits,
  );
  const rangs = new Map(
    produits.map((produit, index) => [produit.id, index + 1]),
  );
  const decorations = config.decorations.enabled
    ? config.decorations.items
    : [];
  const fleur = decorations[0] ?? null;
  const premierCoupDeCoeur =
    produits.find((produit) => produit.enAvant)?.id ?? produits[0]?.id;

  return (
    <>
      <section
        aria-labelledby="nom-boutique"
        className="-mx-4 flex flex-col sm:mx-0"
      >
        <Banniere boutique={boutique} />

        <div className="relative z-[2] -mt-12 px-3 sm:px-8">
          <div className="sl-carte sl-coupe-main relative -rotate-[0.6deg] px-4 pt-6 pb-4 sm:px-6">
            <Ruban position="haut-centre" className="w-20" />
            {fleur ? (
              <Decoration
                id={fleur}
                taille={44}
                inclinaison={14}
                className="absolute -top-6 -right-2"
              />
            ) : null}
            <div className="flex items-center gap-3">
              <LogoBoutique boutique={boutique} taille={64} />
              <div className="flex min-w-0 flex-col">
                <h1
                  id="nom-boutique"
                  className="text-[length:var(--text-h1)] leading-[1.02] text-heading"
                >
                  {boutique.nom}
                </h1>
                {boutique.instagram ? (
                  <Link
                    href={`https://www.instagram.com/${encodeURIComponent(boutique.instagram)}/`}
                    className="-my-2 inline-flex min-h-11 items-center self-start text-sm font-bold text-text-muted underline-offset-4 hover:underline"
                  >
                    @{boutique.instagram}
                  </Link>
                ) : null}
              </div>
            </div>
            {boutique.description ? (
              <p className="mt-3 text-[0.98rem] leading-relaxed">
                {boutique.description}
              </p>
            ) : null}
            {theme.annotations ? (
              <Note className="mt-2 text-[var(--sl-rose-encre)]">
                à commander en ligne, à retirer en boutique{" "}
                <CoeurTrait className="inline size-5 align-[-2px]" />
              </Note>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 px-4 sm:px-8">
          <ul className="flex flex-wrap gap-2 text-sm">
            {adresse ? (
              <li className="inline-flex min-h-9 items-center gap-1.5 rounded-[10px] border border-border/50 bg-surface px-3 py-1 font-semibold text-text">
                <MapPin aria-hidden className="size-4 shrink-0 text-price" />
                <span>Retrait : {adresse}</span>
              </li>
            ) : null}
            {boutique.paiementRetrait ? (
              <li className="inline-flex min-h-9 items-center gap-1.5 rounded-[10px] border border-border/50 bg-surface px-3 py-1 font-semibold text-text">
                <Wallet aria-hidden className="size-4 shrink-0 text-price" />
                Paiement au retrait
              </li>
            ) : null}
          </ul>
          <details className="group sl-carte max-w-md overflow-hidden p-0 text-sm">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-bold [&::-webkit-details-marker]:hidden">
              <Clock aria-hidden className="size-4 text-price" />
              Horaires de retrait
              <ChevronDown
                aria-hidden
                className="ml-auto size-4 transition-transform group-open:rotate-180"
              />
            </summary>
            <ul className="sl-papier-ligne flex flex-col border-t border-dashed border-border py-2 pr-4 pl-10">
              {resumerPlages(boutique).map((jour) => (
                <li
                  key={jour.nom}
                  className="flex min-h-[1.6rem] items-center justify-between gap-4"
                >
                  <span className="font-semibold">{jour.nom}</span>
                  <span
                    className={cn(
                      "tabular-nums",
                      jour.plages.length === 0 && "text-text-muted",
                    )}
                  >
                    {jour.plages.length > 0
                      ? jour.plages.join(", ")
                      : "Pas de retrait"}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </section>

      {boutique.categories.length === 0 ? (
        <div className="sl-carte flex flex-col items-center gap-2 p-8 text-center">
          <Decoration id="coeur" taille={56} />
          <p className="font-display text-2xl font-bold text-heading">
            La carte arrive bientôt
          </p>
          <p className="text-text-muted">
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
                icone: iconeCategorie(categorie),
              }))}
              active={boutique.categories[0].id}
              className="sticky top-0 z-10 -mb-2 bg-[#feece4]/80 pt-1 shadow-[0_8px_10px_-10px_rgb(74_50_41/0.35)] backdrop-blur-md"
            />
          ) : null}
          {boutique.categories.map((categorie) => {
            const icone = iconeCategorie(categorie);
            return (
              <section
                key={categorie.id}
                id={categorie.id}
                aria-labelledby={`titre-${categorie.id}`}
                className="flex scroll-mt-28 flex-col gap-4"
              >
                <div className="flex items-center gap-1">
                  <h3
                    id={`titre-${categorie.id}`}
                    className="text-[length:var(--text-h3)] leading-none"
                  >
                    <Bandeau>
                      {icone ? (
                        <Image
                          src={icone}
                          alt=""
                          width={30}
                          height={30}
                          className="sl-sticker -my-1 -ml-1 size-[30px]"
                        />
                      ) : null}
                      {categorie.nom}
                      <CoeurTrait className="size-4 text-[var(--sl-rose-ancien)]" />
                    </Bandeau>
                  </h3>
                  <span className="ml-auto text-sm text-on-bg-muted">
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
                        ruban={produit.id === premierCoupDeCoeur}
                        action={
                          produit.options.length > 0 ? (
                            <Button
                              asChild
                              taille="sm"
                              className={CLASSES_BOUTON_CARTE}
                            >
                              <Link
                                href={href}
                                aria-label={`Choisir les options de ${produit.nom}`}
                              >
                                <Plus
                                  aria-hidden
                                  className="size-[1.1rem]"
                                  strokeWidth={2.6}
                                />
                                <span
                                  aria-hidden
                                  className="hidden min-[420px]:inline"
                                >
                                  Choisir
                                </span>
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
            );
          })}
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
