"use client";

import { useActionState, useMemo, useState } from "react";
import { MessageFormulaire } from "@/components/formulaires/message";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { enregistrerCampagne } from "@/features/campagnes/actions";
import {
  INTENTIONS,
  prixReduit,
  REDUCTIONS,
  type Intention,
  type SaisieFenetre,
} from "@/features/campagnes/intentions";
import type { ProduitOffre } from "@/features/campagnes/lecture";
import { formaterPrix, lirePrixCentimes, saisirPrix } from "@/features/catalogue/prix";
import { cn } from "@/lib/cn";
import { ETAT_INITIAL } from "@/lib/formulaire";

type Article = { prix: string; quantite: string; maxParCommande: string };

export type ValeursCampagne = {
  id: string;
  nom: string;
  description: string;
  saisie: SaisieFenetre;
  limite: string;
  reduction: number;
  articles: Record<string, Article>;
};

function ErreurChamp({ id, texte }: { id: string; texte?: string }) {
  if (!texte) return null;
  return (
    <p id={id} className="text-sm font-medium text-danger-text">
      {texte}
    </p>
  );
}

export function FormulaireCampagne({
  intention,
  produits,
  aujourdhui,
  valeurs,
  peutPublier,
}: {
  intention: Intention;
  produits: ProduitOffre[];
  aujourdhui: string;
  valeurs: ValeursCampagne;
  peutPublier: boolean;
}) {
  const [etat, envoyer, enCours] = useActionState(enregistrerCampagne, ETAT_INITIAL);
  const [nom, setNom] = useState(valeurs.nom);
  const [description, setDescription] = useState(valeurs.description);
  const [saisie, setSaisie] = useState(valeurs.saisie);
  const [limite, setLimite] = useState(valeurs.limite);
  const [reduction, setReduction] = useState(valeurs.reduction);
  const [articles, setArticles] = useState(valeurs.articles);

  const parId = useMemo(() => new Map(produits.map((produit) => [produit.id, produit])), [produits]);
  const choisis = produits.filter((produit) => articles[produit.id]);
  const charge = JSON.stringify(
    choisis.map((produit) => ({ produit: produit.id, ...articles[produit.id] })),
  );

  const changer = (champ: keyof SaisieFenetre) => (evenement: React.ChangeEvent<HTMLInputElement>) =>
    setSaisie((actuelle) => ({ ...actuelle, [champ]: evenement.target.value }));

  function basculer(id: string) {
    setArticles((actuels) => {
      if (actuels[id]) {
        return Object.fromEntries(Object.entries(actuels).filter(([cle]) => cle !== id));
      }
      const produit = parId.get(id);
      return {
        ...actuels,
        [id]: { prix: produit ? saisirPrix(prixReduit(produit.prix, reduction)) : "", quantite: "", maxParCommande: "" },
      };
    });
  }

  function appliquerReduction(taux: number) {
    setReduction(taux);
    setArticles((actuels) =>
      Object.fromEntries(
        Object.entries(actuels).map(([id, article]) => {
          const produit = parId.get(id);
          return [id, produit ? { ...article, prix: saisirPrix(prixReduit(produit.prix, taux)) } : article];
        }),
      ),
    );
  }

  function modifier(id: string, champ: keyof Article, valeur: string) {
    setArticles((actuels) => (actuels[id] ? { ...actuels, [id]: { ...actuels[id], [champ]: valeur } } : actuels));
  }

  const erreurs = etat.erreurs ?? {};
  const quantiteRequise = intention === "unsold";

  return (
    <form action={envoyer} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="id" value={valeurs.id} />
      <input type="hidden" name="intention" value={intention} />
      <input type="hidden" name="articles" value={charge} />

      <section className="sl-carte flex flex-col gap-4 p-5">
        <h2 className="text-[length:var(--text-h2)] text-heading">L’offre</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="campagne-nom">Nom affiché aux clients</Label>
          <Input
            id="campagne-nom"
            name="nom"
            value={nom}
            onChange={(evenement) => setNom(evenement.target.value)}
            maxLength={80}
            required
            aria-invalid={erreurs.nom ? true : undefined}
            aria-describedby={erreurs.nom ? "campagne-nom-erreur" : undefined}
          />
          <ErreurChamp id="campagne-nom-erreur" texte={erreurs.nom} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="campagne-description">Petit mot (facultatif)</Label>
          <Textarea
            id="campagne-description"
            name="description"
            value={description}
            onChange={(evenement) => setDescription(evenement.target.value)}
            maxLength={300}
            className="min-h-20"
          />
        </div>
      </section>

      <section className="sl-carte flex flex-col gap-4 p-5" aria-describedby={erreurs.fenetre ? "campagne-fenetre-erreur" : undefined}>
        <h2 className="text-[length:var(--text-h2)] text-heading">Retrait</h2>
        {intention === "unsold" ? (
          <>
            <p className="text-text-muted">Aujourd’hui, dès la publication.</p>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="campagne-heure-fin">Jusqu’à</Label>
              <Input id="campagne-heure-fin" type="time" name="heureFin" value={saisie.heureFin} onChange={changer("heureFin")} required />
            </div>
          </>
        ) : null}
        {intention === "happy_hour" ? (
          <>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="campagne-jour">Jour</Label>
              <Input id="campagne-jour" type="date" name="jour" min={aujourdhui} value={saisie.jour} onChange={changer("jour")} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="campagne-heure-debut">De</Label>
                <Input id="campagne-heure-debut" type="time" name="heureDebut" value={saisie.heureDebut} onChange={changer("heureDebut")} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="campagne-heure-fin">À</Label>
                <Input id="campagne-heure-fin" type="time" name="heureFin" value={saisie.heureFin} onChange={changer("heureFin")} required />
              </div>
            </div>
          </>
        ) : null}
        {intention === "first_buyers" ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="campagne-jour">Du</Label>
                <Input id="campagne-jour" type="date" name="jour" min={aujourdhui} value={saisie.jour} onChange={changer("jour")} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="campagne-jour-fin">Au</Label>
                <Input id="campagne-jour-fin" type="date" name="jourFin" min={saisie.jour} value={saisie.jourFin} onChange={changer("jourFin")} required />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="campagne-limite">Nombre de commandes au prix de l’offre</Label>
              <Input
                id="campagne-limite"
                name="limite"
                inputMode="numeric"
                value={limite}
                onChange={(evenement) => setLimite(evenement.target.value)}
                aria-invalid={erreurs.limite ? true : undefined}
                aria-describedby="campagne-limite-aide"
              />
              <p id="campagne-limite-aide" className="text-sm text-text-muted">
                Une commande annulée libère sa place.
              </p>
              <ErreurChamp id="campagne-limite-erreur" texte={erreurs.limite} />
            </div>
          </>
        ) : null}
        {/* Champs non affichés pour cette intention : valeurs par défaut transmises telles quelles. */}
        {intention !== "happy_hour" && intention !== "first_buyers" ? <input type="hidden" name="jour" value={saisie.jour} /> : null}
        {intention !== "first_buyers" ? <input type="hidden" name="jourFin" value={saisie.jourFin} /> : null}
        {intention !== "happy_hour" ? <input type="hidden" name="heureDebut" value={saisie.heureDebut} /> : null}
        {intention === "first_buyers" ? <input type="hidden" name="heureFin" value={saisie.heureFin} /> : null}
        {intention !== "first_buyers" ? <input type="hidden" name="limite" value="" /> : null}
        <ErreurChamp id="campagne-fenetre-erreur" texte={erreurs.fenetre} />
      </section>

      <section className="sl-carte flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[length:var(--text-h2)] text-heading">Produits</h2>
          <div className="flex min-w-40 flex-col gap-1.5">
            <Label htmlFor="campagne-reduction">Réduction proposée</Label>
            <Select
              id="campagne-reduction"
              name="reduction"
              value={reduction}
              onChange={(evenement) => appliquerReduction(Number(evenement.target.value))}
            >
              {REDUCTIONS.map((taux) => (
                <option key={taux} value={taux}>
                  −{taux} %
                </option>
              ))}
            </Select>
          </div>
        </div>
        <p className="text-sm text-text-muted">
          Le prix de chaque produit se calcule avec la réduction. Vous pouvez l’ajuster.
          {quantiteRequise ? " Pour des invendus, indiquez combien de pièces il reste." : ""}
        </p>
        {erreurs.articles && !parId.has(erreurs.articles) ? <ErreurChamp id="campagne-articles-erreur" texte={erreurs.articles} /> : null}
        {produits.length === 0 ? (
          <p className="text-text-muted">Aucun produit en vente. Ajoutez-en dans le catalogue.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {produits.map((produit) => {
              const article = articles[produit.id];
              const centimes = article ? lirePrixCentimes(article.prix) : null;
              const enErreur = erreurs.articles === produit.id;
              return (
                <li
                  key={produit.id}
                  className={cn(
                    "rounded-input border bg-surface-raised",
                    article ? "border-heading/50" : "border-border-soft",
                    enErreur && "border-danger",
                  )}
                >
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2">
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-[var(--heading)]"
                      checked={Boolean(article)}
                      onChange={() => basculer(produit.id)}
                    />
                    <span className="flex min-w-0 flex-1 flex-col leading-tight">
                      <span className="font-medium text-heading">{produit.nom}</span>
                      <span className="text-sm text-text-muted">{produit.categorie}</span>
                    </span>
                    <span className="text-sm font-medium tabular-nums text-text-muted">{formaterPrix(produit.prix)}</span>
                  </label>
                  {article ? (
                    <div className="grid grid-cols-1 gap-3 border-t border-border-soft px-3 pt-3 pb-3 min-[400px]:grid-cols-3">
                      <div className="flex flex-col gap-1">
                        <Label htmlFor={`prix-${produit.id}`}>Prix de l’offre (€)</Label>
                        <Input
                          id={`prix-${produit.id}`}
                          inputMode="decimal"
                          value={article.prix}
                          onChange={(evenement) => modifier(produit.id, "prix", evenement.target.value)}
                          aria-invalid={enErreur || (centimes !== null && centimes >= produit.prix) ? true : undefined}
                        />
                        {centimes !== null && centimes < produit.prix ? (
                          <span className="text-xs text-text-muted">
                            au lieu de <s>{formaterPrix(produit.prix)}</s>
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label htmlFor={`quantite-${produit.id}`}>{quantiteRequise ? "Pièces en offre" : "Pièces (facultatif)"}</Label>
                        <Input
                          id={`quantite-${produit.id}`}
                          inputMode="numeric"
                          placeholder={quantiteRequise ? undefined : "Sans limite"}
                          value={article.quantite}
                          onChange={(evenement) => modifier(produit.id, "quantite", evenement.target.value)}
                        />
                        {produit.quotaJour !== null ? (
                          <span className="text-xs text-text-muted">{produit.quotaJour} au plus par jour</span>
                        ) : null}
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label htmlFor={`max-${produit.id}`}>Par commande</Label>
                        <Input
                          id={`max-${produit.id}`}
                          inputMode="numeric"
                          placeholder="Sans limite"
                          value={article.maxParCommande}
                          onChange={(evenement) => modifier(produit.id, "maxParCommande", evenement.target.value)}
                        />
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="flex flex-col gap-3">
        <MessageFormulaire etat={etat} />
        <p className="text-sm text-text-muted">
          {INTENTIONS[intention].libelle} · {choisis.length} produit{choisis.length > 1 ? "s" : ""}. Une offre publiée ne se modifie plus.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          {peutPublier ? (
            <Button type="submit" name="publier" value="1" taille="lg" enCours={enCours} disabled={choisis.length === 0}>
              Publier l’offre
            </Button>
          ) : null}
          <Button type="submit" variante="secondaire" taille="lg" disabled={enCours}>
            Enregistrer le brouillon
          </Button>
        </div>
      </div>
    </form>
  );
}
