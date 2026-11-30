"use client";

import { useEffect, useState } from "react";
import { Marque } from "@/components/brand/marque";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardText, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

type Offre = {
  code: string;
  name: string;
  monthly_price_cents: number;
  yearly_price_cents: number;
};

type Sante =
  | { etat: "chargement" }
  | { etat: "ok"; environnement: string; offres: Offre[] }
  | { etat: "erreur"; message: string };

function euros(centimes: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(centimes / 100);
}

export function VitrineSocle() {
  const [sante, setSante] = useState<Sante>({ etat: "chargement" });

  useEffect(() => {
    let ignore = false;
    fetch("/api/sante")
      .then(async (reponse) => {
        const corps = (await reponse.json()) as {
          ok?: boolean;
          environnement?: string;
          offres?: Offre[];
          message?: string;
        };
        if (!reponse.ok || !corps.ok || !corps.offres || !corps.environnement) {
          throw new Error(corps.message ?? "Connexion impossible");
        }
        return { environnement: corps.environnement, offres: corps.offres };
      })
      .then((resultat) => {
        if (!ignore) {
          setSante({ etat: "ok", ...resultat });
        }
      })
      .catch((erreur: unknown) => {
        if (!ignore) {
          setSante({
            etat: "erreur",
            message:
              erreur instanceof Error ? erreur.message : "Connexion impossible",
          });
        }
      });
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-bold tracking-wide text-price uppercase">
          Socle technique
        </p>
        <h1>
          <Marque taille="lg" />
        </h1>
        <p className="max-w-2xl text-text-muted">
          Cette page vérifie les fondations : couleurs, composants et connexion
          à la base locale. Ce n’est pas encore la boutique ni l’espace
          commerçant.
        </p>
      </header>

      <Card>
        <CardTitle>Connexion à la base</CardTitle>
        <div className="mt-4">
          {sante.etat === "chargement" ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : null}
          {sante.etat === "erreur" ? (
            <Alert ton="erreur">{sante.message}</Alert>
          ) : null}
          {sante.etat === "ok" ? (
            <div className="flex flex-col gap-3">
              <Alert ton="succes">
                Base locale joignable. Environnement : {sante.environnement}.
              </Alert>
              <ul className="grid gap-3 sm:grid-cols-3">
                {sante.offres.map((offre) => (
                  <li
                    key={offre.code}
                    className="rounded-card border border-border bg-surface-raised p-3"
                  >
                    <p className="font-display text-xl">{offre.name}</p>
                    <p className="text-price">
                      {euros(offre.monthly_price_cents)} HT / mois
                    </p>
                    <p className="text-sm text-text-muted">
                      {euros(offre.yearly_price_cents)} HT / an
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Card>

      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardTitle>Boutons</CardTitle>
          <CardText className="mt-2">
            La forme vient du thème. Le texte reste lisible sur le rose.
          </CardText>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button>Primaire</Button>
            <Button variante="secondaire">Secondaire</Button>
            <Button variante="fantome">Fantôme</Button>
            <Button variante="danger">Danger</Button>
          </div>
        </Card>
        <Card>
          <CardTitle>Badges et alerte</CardTitle>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge>Neutre</Badge>
            <Badge ton="succes">Succès</Badge>
            <Badge ton="avertissement">Avertissement</Badge>
            <Badge ton="erreur">Erreur</Badge>
            <Badge ton="information">Information</Badge>
            <Badge ton="indisponible">Indisponible</Badge>
          </div>
          <Alert className="mt-4" ton="information">
            Les messages d’erreur restent courts et ne dévoilent pas le détail
            technique.
          </Alert>
        </Card>
      </section>

      <Card>
        <CardTitle>Champs</CardTitle>
        <form
          className="mt-4 grid gap-4 md:grid-cols-2"
          onSubmit={(evenement) => evenement.preventDefault()}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="nom">Nom de la boutique</Label>
            <Input
              id="nom"
              name="nom"
              placeholder="Boulangerie Dupont"
              autoComplete="organization"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="offre">Offre</Label>
            <Select id="offre" name="offre" defaultValue="starter">
              <option value="starter">Starter</option>
              <option value="solo">Solo</option>
              <option value="multi">Multi</option>
            </Select>
          </div>
          <div className="flex flex-col gap-2 md:col-span-2">
            <Label htmlFor="note">Description</Label>
            <Textarea
              id="note"
              name="note"
              placeholder="Quelques mots sur la boutique"
            />
          </div>
        </form>
      </Card>

      <div>
        <Dialog
          titre="Fenêtre de confirmation"
          description="Les fenêtres utilisent le même fond et les mêmes boutons que le reste du socle."
          declencheur={
            <Button variante="secondaire">Ouvrir une fenêtre</Button>
          }
        >
          <p>
            Rien n’est enregistré depuis cette fenêtre. Elle sert uniquement à
            vérifier le composant.
          </p>
        </Dialog>
      </div>
    </main>
  );
}
