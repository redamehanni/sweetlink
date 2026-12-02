import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { archiverCampagne, cloturerCampagne, publierCampagne } from "@/features/campagnes/actions";
import { piecesRestantes, placesRestantes } from "@/features/campagnes/affichage";
import { etatCampagne } from "@/features/campagnes/intentions";
import { lireCampagne } from "@/features/campagnes/lecture";
import { messageCampagne } from "@/features/campagnes/messages";
import { BadgeEtat, CarteSuivi } from "@/features/campagnes/ui/carte-suivi";
import { PartageOffre } from "@/features/campagnes/ui/partage";
import { VisuelOffre } from "@/features/campagnes/ui/visuel";
import { formaterPrix } from "@/features/catalogue/prix";

export const metadata = { title: "Offre · Sweet Link" };

type Recherche = { erreur?: string; detail?: string; publiee?: string };

export default function PageCampagne({
  params,
  searchParams,
}: {
  params: Promise<{ campagne: string }>;
  searchParams: Promise<Recherche>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Contenu params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({ params, searchParams }: { params: Promise<{ campagne: string }>; searchParams: Promise<Recherche> }) {
  const [{ campagne: id }, recherche] = await Promise.all([params, searchParams]);
  const lecture = await lireCampagne(id);
  if (!lecture) redirect("/onboarding");
  const { campagne, droit, peutEcrire, fuseau, entreprise } = lecture;
  if (!campagne) notFound();

  const etat = etatCampagne(campagne);
  const ouverte = etat === "en_cours" || etat === "programmee";
  const chemin = `/${entreprise.slug}/offre/${campagne.slug}`;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/app/campagnes" className="inline-flex min-h-11 items-center text-sm font-medium text-heading">
        ← Offres
      </Link>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">{campagne.name}</h1>
          <BadgeEtat campagne={campagne} />
        </div>
        {campagne.description ? <p className="max-w-2xl text-text-muted">{campagne.description}</p> : null}
      </header>

      {recherche.erreur ? <Alert ton="erreur">{messageCampagne(recherche.erreur, recherche.detail)}</Alert> : null}
      {recherche.publiee && !recherche.erreur ? (
        <Alert ton="succes">Offre publiée. Partagez le lien en story ou en bio.</Alert>
      ) : null}

      {ouverte ? (
        <Card className="flex flex-col gap-3">
          <CardTitle>Lien de l’offre</CardTitle>
          <PartageOffre chemin={chemin} titre={campagne.name} />
        </Card>
      ) : null}

      {ouverte && placesRestantes(campagne) !== 0 ? (
        <Card className="flex flex-col gap-3">
          <CardTitle>Visuel pour la story</CardTitle>
          <VisuelOffre chemin={chemin} fichier={`${entreprise.slug}-${campagne.slug}.png`} titre={campagne.name} />
        </Card>
      ) : null}

      <Card className="flex flex-col gap-3">
        <CardTitle>Suivi</CardTitle>
        <CarteSuivi campagne={campagne} fuseau={fuseau} />
      </Card>

      <Card className="flex flex-col gap-3">
        <CardTitle>Produits</CardTitle>
        <ul className="flex flex-col divide-y divide-border-soft">
          {campagne.campaign_items.map((article) => {
            const reste = piecesRestantes(article);
            return (
              <li key={article.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2.5">
                <span className="font-medium text-heading">{article.products?.name ?? "Produit retiré"}</span>
                <span className="tabular-nums">
                  <strong className="text-price">{formaterPrix(article.price_cents)}</strong>{" "}
                  <s className="text-sm text-text-muted">{formaterPrix(article.reference_price_cents)}</s>
                </span>
                <span className="w-full text-sm text-text-muted">
                  {article.quantity_limit === null
                    ? `${article.quantity_reserved} vendu${article.quantity_reserved > 1 ? "s" : ""}, sans limite`
                    : `${article.quantity_reserved} vendu${article.quantity_reserved > 1 ? "s" : ""} sur ${article.quantity_limit} · ${reste} restant${(reste ?? 0) > 1 ? "s" : ""}`}
                  {article.max_per_order ? ` · ${article.max_per_order} au plus par commande` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      {peutEcrire ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {etat === "brouillon" ? (
            <>
              {droit ? (
                <form action={publierCampagne}>
                  <input type="hidden" name="campagne" value={campagne.id} />
                  <Button type="submit" taille="lg" className="w-full sm:w-auto">
                    Publier l’offre
                  </Button>
                </form>
              ) : null}
              <Button asChild variante="secondaire" taille="lg">
                <Link href={`/app/campagnes/${campagne.id}/modifier`}>Modifier</Link>
              </Button>
              <form action={archiverCampagne}>
                <input type="hidden" name="campagne" value={campagne.id} />
                <Button type="submit" variante="fantome" taille="lg" className="w-full text-danger-text sm:w-auto">
                  Supprimer le brouillon
                </Button>
              </form>
            </>
          ) : null}
          {ouverte ? (
            <form action={cloturerCampagne} className="flex flex-col gap-2">
              <input type="hidden" name="campagne" value={campagne.id} />
              <Button type="submit" variante="secondaire" taille="lg" className="w-full sm:w-auto">
                Clôturer l’offre
              </Button>
              <p className="text-sm text-text-muted">Les commandes déjà passées restent valables.</p>
            </form>
          ) : null}
          {etat === "terminee" || etat === "cloturee" ? (
            <form action={archiverCampagne}>
              <input type="hidden" name="campagne" value={campagne.id} />
              <Button type="submit" variante="secondaire" taille="lg" className="w-full sm:w-auto">
                Archiver
              </Button>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
