import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Card, CardText, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { etatCampagne, INTENTIONS, ORDRE_INTENTIONS } from "@/features/campagnes/intentions";
import { lireCampagnes, type CampagneLue } from "@/features/campagnes/lecture";
import { BadgeEtat, CarteSuivi } from "@/features/campagnes/ui/carte-suivi";

export const metadata: Metadata = { title: "Offres · Sweet Link" };

export default function PageCampagnes() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Contenu />
    </Suspense>
  );
}

function Groupe({ titre, campagnes, fuseau }: { titre: string; campagnes: CampagneLue[]; fuseau: string }) {
  if (campagnes.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[length:var(--text-h2)] text-heading">{titre}</h2>
      <ul className="flex flex-col gap-3">
        {campagnes.map((campagne) => (
          <li key={campagne.id}>
            <Card className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/app/campagnes/${campagne.id}`}
                  className="inline-flex min-h-11 items-center font-display text-xl text-heading underline-offset-4 hover:underline"
                >
                  {campagne.name}
                </Link>
                <BadgeEtat campagne={campagne} />
              </div>
              <CarteSuivi campagne={campagne} fuseau={fuseau} />
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Contenu() {
  const espace = await lireCampagnes();
  if (!espace) redirect("/onboarding");
  const { campagnes, droit, peutEcrire, fuseau } = espace;

  const etats = campagnes.map((campagne) => ({ campagne, etat: etatCampagne(campagne) }));
  const choisir = (...voulus: string[]) => etats.filter(({ etat }) => voulus.includes(etat)).map(({ campagne }) => campagne);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Offres</h1>
        <p className="max-w-2xl text-text-muted">
          Une offre met quelques produits à prix doux pendant une période courte. Partagez son lien en story : la
          commande se passe dans votre boutique, au prix de l’offre.
        </p>
      </header>

      {!droit ? (
        <Alert ton="information">
          Les offres sont comprises pendant l’essai et dans les formules Solo et Multi. La formule Starter ne les
          inclut pas.
        </Alert>
      ) : peutEcrire ? (
        <section className="flex flex-col gap-3" aria-labelledby="nouvelle-offre">
          <h2 id="nouvelle-offre" className="text-[length:var(--text-h2)] text-heading">
            Créer une offre
          </h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {ORDRE_INTENTIONS.map((intention) => (
              <li key={intention}>
                <Link
                  href={`/app/campagnes/nouvelle?intention=${intention}`}
                  className="sl-carte flex h-full min-h-28 flex-col gap-1 p-4 transition-[translate] hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <span className="font-display text-xl text-heading">{INTENTIONS[intention].libelle}</span>
                  <span className="text-sm text-text-muted">{INTENTIONS[intention].resume}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="text-sm text-text-muted">Consultation seule.</p>
      )}

      {campagnes.length === 0 ? (
        <Card>
          <CardTitle>Aucune offre pour l’instant</CardTitle>
          <CardText>Vos offres et leurs résultats apparaîtront ici.</CardText>
        </Card>
      ) : (
        <>
          <Groupe titre="En cours et à venir" campagnes={choisir("en_cours", "programmee")} fuseau={fuseau} />
          <Groupe titre="Brouillons" campagnes={choisir("brouillon")} fuseau={fuseau} />
          <Groupe titre="Terminées" campagnes={choisir("terminee", "cloturee", "archivee")} fuseau={fuseau} />
        </>
      )}
    </div>
  );
}
