import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardText, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarreEtapes } from "@/features/onboarding/etapes";
import { lireEtatOnboarding, type DecisionEssai } from "@/features/onboarding/etat";
import { BoutonRelance, FormulaireContestation } from "@/features/onboarding/formulaires";

export default function PageEssai() {
  return (
    <>
      <BarreEtapes actuelle={2} />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Contenu />
      </Suspense>
    </>
  );
}

function date(valeur: string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(new Date(valeur));
}

const CONTESTABLES: DecisionEssai[] = ["refused", "manual_review", "extra_verification"];

async function Contenu() {
  const { entreprise, essai } = await lireEtatOnboarding();
  if (!entreprise) redirect("/onboarding");

  const decision = essai?.decision ?? null;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">{entreprise.name}</h1>
        <p className="text-text-muted">
          Votre boutique est créée{entreprise.city ? ` à ${entreprise.city}` : ""}. Identifiant de la boutique :{" "}
          <span className="font-medium text-heading">{entreprise.slug}</span>.
        </p>
      </header>

      {decision === "approved" && essai?.finLe ? (
        <Card className="flex flex-col gap-3">
          <CardTitle>Essai gratuit activé</CardTitle>
          <CardText>
            Vous profitez de toutes les fonctionnalités jusqu’au {date(essai.finLe)}, sans carte bancaire.
          </CardText>
        </Card>
      ) : null}

      {decision === "pending" || decision === null ? (
        <Card className="flex flex-col gap-3">
          <CardTitle>Vérification en attente</CardTitle>
          <CardText>
            Le répertoire Sirene n’a pas pu confirmer votre établissement pour le moment. Votre essai n’est pas refusé :
            la vérification sera refaite.
          </CardText>
          <BoutonRelance />
        </Card>
      ) : null}

      {decision === "extra_verification" || decision === "manual_review" ? (
        <Card className="flex flex-col gap-3">
          <CardTitle>Votre demande est examinée</CardTitle>
          <CardText>
            Certaines informations demandent une vérification par notre équipe. Vous pouvez continuer à configurer
            votre boutique ; nous revenons vers vous par email, généralement sous 48 h ouvrées.
          </CardText>
        </Card>
      ) : null}

      {decision === "refused" ? (
        <Card className="flex flex-col gap-3">
          <CardTitle>Essai gratuit non disponible</CardTitle>
          <CardText>
            Un essai gratuit a déjà été utilisé pour cette entreprise, ou les vérifications n’ont pas abouti. Vous pouvez
            souscrire une offre dès maintenant, ou demander un nouvel examen si vous pensez qu’il s’agit d’une erreur.
          </CardText>
        </Card>
      ) : null}

      {decision && CONTESTABLES.includes(decision) ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-medium text-heading">Contester ou compléter</h2>
          <FormulaireContestation />
        </section>
      ) : null}

      <Alert ton="information">
        Prochaine étape : préparer le catalogue. Les horaires de retrait et l’activation de la boutique arrivent ensuite.
      </Alert>

      <div className="flex flex-col gap-3">
        <Button asChild taille="lg">
          <Link href="/onboarding/catalogue">Préparer le catalogue</Link>
        </Button>
        <Button asChild variante="secondaire" taille="lg">
          <Link href="/app">Aller à mon espace</Link>
        </Button>
      </div>
    </div>
  );
}
