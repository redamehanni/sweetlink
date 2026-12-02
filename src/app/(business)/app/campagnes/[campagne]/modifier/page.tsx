import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { INTENTIONS, saisieDepuis } from "@/features/campagnes/intentions";
import { lireCampagne, lireProduitsOffre } from "@/features/campagnes/lecture";
import { FormulaireCampagne } from "@/features/campagnes/ui/formulaire-campagne";
import { saisirPrix } from "@/features/catalogue/prix";
import { jourLocal } from "@/lib/dates";

export const metadata = { title: "Modifier l’offre · Sweet Link" };

export default function PageModifierCampagne({ params }: { params: Promise<{ campagne: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: Promise<{ campagne: string }> }) {
  const { campagne: id } = await params;
  const [lecture, catalogue] = await Promise.all([lireCampagne(id), lireProduitsOffre()]);
  if (!lecture || !catalogue) redirect("/onboarding");
  const { campagne, droit, peutEcrire } = lecture;
  if (!campagne) notFound();
  if (!peutEcrire || campagne.status !== "draft") redirect(`/app/campagnes/${id}`);

  return (
    <div className="flex flex-col gap-5">
      <Link href={`/app/campagnes/${id}`} className="inline-flex min-h-11 items-center text-sm font-medium text-heading">
        ← {campagne.name}
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Modifier le brouillon</h1>
        <p className="text-text-muted">{INTENTIONS[campagne.intent].libelle}</p>
      </header>
      <FormulaireCampagne
        intention={campagne.intent}
        produits={catalogue.produits}
        aujourdhui={jourLocal(new Date(), catalogue.fuseau)}
        peutPublier={droit}
        valeurs={{
          id: campagne.id,
          nom: campagne.name,
          description: campagne.description,
          saisie: saisieDepuis(campagne, catalogue.fuseau),
          limite: campagne.orders_limit === null ? "" : String(campagne.orders_limit),
          reduction: INTENTIONS[campagne.intent].reduction,
          articles: Object.fromEntries(
            campagne.campaign_items.map((article) => [
              article.product_id,
              {
                prix: saisirPrix(article.price_cents),
                quantite: article.quantity_limit === null ? "" : String(article.quantity_limit),
                maxParCommande: article.max_per_order === null ? "" : String(article.max_per_order),
              },
            ]),
          ),
        }}
      />
    </div>
  );
}
