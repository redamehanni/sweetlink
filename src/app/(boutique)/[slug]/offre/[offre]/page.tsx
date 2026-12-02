import { Plus, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Sticker } from "@/components/brand/sticker";
import { ProductCard } from "@/components/storefront/product-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { indexerProduits, lireBoutique } from "@/features/boutique/lecture";
import { lireOffre } from "@/features/boutique/offres";
import type { Boutique } from "@/features/boutique/types";
import { BarrePanier } from "@/features/boutique/ui/barre-panier";
import { BoutonAjouter, CLASSES_BOUTON_CARTE } from "@/features/boutique/ui/bouton-ajouter";
import { CadreBoutique } from "@/features/boutique/ui/cadre";
import { libelleFenetre } from "@/features/campagnes/affichage";
import { RetenirOffre } from "@/features/commande/use-offre";
import { formaterDateHeure } from "@/lib/dates";

export async function generateMetadata({ params }: PageProps<"/[slug]/offre/[offre]">): Promise<Metadata> {
  const { slug } = await params;
  const boutique = await lireBoutique(slug);
  if (!boutique) return { title: "Boutique introuvable" };
  return {
    title: `Offre · ${boutique.nom}`,
    description: `Une offre de ${boutique.nom}, à commander en ligne et à retirer en boutique.`,
  };
}

export default function PageOffre({ params }: PageProps<"/[slug]/offre/[offre]">) {
  return (
    <Suspense fallback={<Skeleton className="m-4 h-96" />}>
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: PageProps<"/[slug]/offre/[offre]">["params"] }) {
  const { slug, offre } = await params;
  const boutique = await lireBoutique(slug);
  if (!boutique) notFound();

  return (
    <CadreBoutique boutique={boutique} retour={{ href: `/${boutique.slug}`, libelle: "Toute la boutique" }}>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <DetailOffre boutique={boutique} slugOffre={offre} />
      </Suspense>
    </CadreBoutique>
  );
}

function OffreTerminee({ boutique, message }: { boutique: Boutique; message: string }) {
  return (
    <div className="sl-carte flex flex-col items-center gap-3 px-5 py-8 text-center">
      <Sticker objet="sac_kraft" taille={96} inclinaison={-6} />
      <h1 className="font-display text-2xl font-bold text-heading">{message}</h1>
      <p className="text-text-muted">Tous les produits restent à commander au prix habituel.</p>
      <Button asChild className="mt-1">
        <Link href={`/${boutique.slug}`}>Voir la boutique</Link>
      </Button>
    </div>
  );
}

async function DetailOffre({ boutique, slugOffre }: { boutique: Boutique; slugOffre: string }) {
  await connection();
  const offre = await lireOffre(boutique.id, slugOffre.toLowerCase());
  if (!offre) return <OffreTerminee boutique={boutique} message="Cette offre est terminée" />;
  if (offre.placesRestantes === 0) {
    return <OffreTerminee boutique={boutique} message="Toutes les places de l’offre sont prises" />;
  }

  const maintenant = new Date();
  const commencee = Date.parse(offre.debut) <= maintenant.getTime();
  const produits = indexerProduits(boutique);
  const articles = offre.articles.filter((article) => produits.has(article.produitId));
  const enOffre = new Map(articles.map((article) => [article.produitId, article]));
  const fenetre = libelleFenetre(
    { intent: offre.intention, pickup_starts_at: offre.retraitDebut, pickup_ends_at: offre.retraitFin },
    boutique.fuseau,
    maintenant,
  );

  return (
    <>
      {commencee ? (
        <RetenirOffre
          businessId={boutique.id}
          id={offre.id}
          expire={offre.fin}
          articles={articles.map(({ produitId, prix, maxParCommande }) => ({ produitId, prix, maxParCommande }))}
        />
      ) : null}
      <header className="flex flex-col gap-2">
        <p className="inline-flex items-center gap-1.5 self-start rounded-full bg-[var(--sl-butter-cream)] px-3 py-1 text-sm font-bold text-[var(--sl-chocolat)]">
          <Tag aria-hidden className="size-4" />
          Offre
        </p>
        <h1 className="text-[length:var(--text-h1)] leading-[0.95] text-on-bg">{offre.nom}</h1>
        {offre.description ? <p className="text-on-bg-muted">{offre.description}</p> : null}
        <p className="font-bold text-on-bg">{fenetre}</p>
        {offre.placesRestantes !== null ? (
          <p className="text-on-bg">
            Plus que <strong>{offre.placesRestantes}</strong> commande{offre.placesRestantes > 1 ? "s" : ""} au prix de
            l’offre.
          </p>
        ) : null}
        {!commencee ? (
          <p className="sl-carte p-3 text-sm text-heading">
            L’offre commence {formaterDateHeure(offre.debut, boutique.fuseau)}. Revenez à ce moment-là pour commander.
          </p>
        ) : null}
      </header>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
        {articles.map((article, rang) => {
          const produit = produits.get(article.produitId)!;
          const href = `/${boutique.slug}/produit/${produit.id}`;
          const epuise = article.restant === 0;
          return (
            <ProductCard
              key={produit.id}
              nom={produit.nom}
              description={produit.description}
              prixCentimes={Math.min(article.prix, produit.prix)}
              prixBarreCentimes={produit.prix}
              mention={
                epuise ? "Épuisé" : article.restant !== null ? `Plus que ${article.restant}` : undefined
              }
              visuel={{
                illustrationId: produit.illustrationId,
                categorieIllustrationId: produit.categorieIllustrationId,
                imageMode: produit.modeImage,
                photoUrl: produit.photoUrl,
              }}
              mode={boutique.config.displayMode}
              afficherDescription={boutique.config.showDescriptions}
              rang={rang}
              lien={href}
              action={
                !commencee || epuise ? undefined : produit.options.length > 0 ? (
                  <Button asChild taille="sm" className={CLASSES_BOUTON_CARTE}>
                    <Link href={href} aria-label={`Choisir les options de ${produit.nom}`}>
                      <Plus aria-hidden className="size-[1.1rem]" strokeWidth={2.6} />
                      <span aria-hidden className="hidden min-[420px]:inline">
                        Choisir
                      </span>
                    </Link>
                  </Button>
                ) : (
                  <BoutonAjouter businessId={boutique.id} produitId={produit.id} nom={produit.nom} />
                )
              }
            />
          );
        })}
      </div>

      <p className="text-sm text-on-bg-muted">
        Le prix de l’offre s’applique dans votre panier. Les autres produits de la boutique restent au prix habituel.
      </p>

      {commencee ? (
        <BarrePanier businessId={boutique.id} slug={boutique.slug} produits={[...produits.values()]} offre={enOffre} />
      ) : null}
    </>
  );
}
