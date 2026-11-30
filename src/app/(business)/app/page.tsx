import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Note } from "@/components/brand/note";
import { Sticker } from "@/components/brand/sticker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardText, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FormulaireLogo } from "@/features/catalogue/formulaires";
import {
  lireAdhesion,
  lireCompteurs,
  urlMedia,
} from "@/features/catalogue/lecture";
import { SyntheseJour } from "@/features/commandes/ui/synthese";
import { lireEtatOnboarding } from "@/features/onboarding/etat";
import { creerClientServeur } from "@/lib/supabase/server";

export default function PageEspace() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Contenu />
    </Suspense>
  );
}

const LIBELLES_ESSAI = {
  approved: "Essai gratuit en cours",
  pending: "Vérification en attente",
  extra_verification: "Vérification complémentaire",
  manual_review: "Examen en cours",
  refused: "Essai non disponible",
} as const;

async function Contenu() {
  const adhesion = await lireAdhesion();
  if (!adhesion) redirect("/onboarding");

  const [{ essai }, compteursBruts, droits] = await Promise.all([
    lireEtatOnboarding(),
    lireCompteurs(adhesion.entreprise.id),
    creerClientServeur().then((supabase) =>
      supabase.rpc("business_entitlements", {
        target_business: adhesion.entreprise.id,
      }),
    ),
  ]);
  const offre = droits.data?.[0];
  const compteurs = compteursBruts ?? { total: 0, aRevoir: 0, enLigne: 0 };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-4xl text-heading">
          {adhesion.entreprise.name}
        </h1>
        <Note className="text-xl text-rose-encre">
          votre carnet de boutique
        </Note>
      </div>
      <SyntheseJour />
      {adhesion.entreprise.status === "published" ? (
        <Card
          ruban="haut-gauche"
          className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <Sticker
            objet="sac_kraft"
            taille={52}
            inclinaison={8}
            className="absolute -top-5 right-3"
          />
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Votre boutique</CardTitle>
              <Badge ton="succes">En ligne</Badge>
            </div>
            <CardText>
              Vos clients commandent sur /{adhesion.entreprise.slug} et paient
              au retrait.
            </CardText>
          </div>
          <Button asChild variante="secondaire">
            <Link
              href={`/${adhesion.entreprise.slug}`}
              target="_blank"
              rel="noopener"
            >
              Voir ma boutique
            </Link>
          </Button>
        </Card>
      ) : adhesion.entreprise.status === "onboarding" ? (
        <Card
          ruban="haut-gauche"
          className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <Sticker
            objet="sac_kraft"
            taille={52}
            inclinaison={8}
            className="absolute -top-5 right-3"
          />
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Votre boutique</CardTitle>
              <Badge ton="avertissement">Pas encore en ligne</Badge>
            </div>
            <CardText>
              Horaires de retrait, puis mise en ligne : deux étapes avant les
              premières commandes.
            </CardText>
          </div>
          <Button asChild>
            <Link href="/onboarding">Terminer la configuration</Link>
          </Button>
        </Card>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <CardTitle>Votre offre</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{offre?.plan_code ?? "starter"}</Badge>
            {essai ? <Badge>{LIBELLES_ESSAI[essai.decision]}</Badge> : null}
          </div>
          {essai?.decision === "approved" && essai.finLe ? (
            <CardText>
              Essai jusqu’au{" "}
              {new Intl.DateTimeFormat("fr-FR", {
                dateStyle: "long",
                timeZone: "Europe/Paris",
              }).format(new Date(essai.finLe))}
              .
            </CardText>
          ) : null}
          <Link
            href="/onboarding/essai"
            className="text-sm text-text-muted underline underline-offset-4"
          >
            Détail de la demande d’essai
          </Link>
        </Card>
        <Card className="relative flex flex-col gap-3">
          <Sticker
            objet="panier_osier"
            taille={52}
            inclinaison={-6}
            className="absolute -top-4 right-3"
          />
          <CardTitle>Catalogue</CardTitle>
          <CardText>
            {compteurs.total} produit{compteurs.total > 1 ? "s" : ""}, dont{" "}
            {compteurs.enLigne} en ligne
            {compteurs.aRevoir > 0
              ? ` et ${compteurs.aRevoir} prix à confirmer`
              : ""}
            .
          </CardText>
          <Button asChild>
            <Link href="/app/catalogue">Gérer le catalogue</Link>
          </Button>
        </Card>
      </div>
      <Card className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {adhesion.entreprise.logo_path ? (
          <Image
            src={urlMedia(adhesion.entreprise.logo_path)}
            alt={`Logo de ${adhesion.entreprise.name}`}
            width={96}
            height={96}
            className="size-24 rounded-card object-cover"
          />
        ) : (
          <div className="grid size-24 place-items-center rounded-card bg-bg-muted text-sm text-text-muted">
            Logo
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <CardTitle>Logo de la boutique</CardTitle>
          {adhesion.estProprietaire ? (
            <FormulaireLogo />
          ) : (
            <CardText>Seul le propriétaire peut changer le logo.</CardText>
          )}
        </div>
      </Card>
    </div>
  );
}
