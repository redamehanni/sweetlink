"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Quantite } from "@/components/ui/quantite";
import type { OptionVitrine, ProduitVitrine } from "@/features/boutique/types";
import { formaterPrix } from "@/features/catalogue/prix";
import {
  ajouterLigne,
  LONGUEUR_TEXTE_PAR_DEFAUT,
  MAX_QUANTITE,
  verifierChoix,
  type ChoixOption,
} from "@/features/commande/panier";
import { usePanier } from "@/features/commande/use-panier";

function supplement(centimes: number) {
  if (centimes === 0) return null;
  return `${centimes > 0 ? "+" : "−"} ${formaterPrix(Math.abs(centimes))}`;
}

function aide(option: OptionVitrine) {
  if (option.type === "text")
    return `${option.longueurMax ?? LONGUEUR_TEXTE_PAR_DEFAUT} caractères au plus`;
  if (option.type === "single")
    return option.obligatoire ? "Un choix" : "Facultatif";
  const max = option.max;
  const min = Math.max(option.obligatoire ? 1 : 0, option.min ?? 0);
  if (max && min) return `De ${min} à ${max} choix`;
  if (max) return `Jusqu’à ${max} choix`;
  return min ? `Au moins ${min}` : "Facultatif";
}

export function FicheProduit({
  businessId,
  slug,
  produit,
}: {
  businessId: string;
  slug: string;
  produit: ProduitVitrine;
}) {
  const { modifier } = usePanier(businessId);
  const [choix, setChoix] = useState<Record<string, ChoixOption>>({});
  const [quantite, setQuantite] = useState(1);
  const [tentative, setTentative] = useState(false);
  const [ajoute, setAjoute] = useState(false);

  const liste = Object.values(choix);
  const verification = verifierChoix(produit, liste);
  const plafond = Math.min(
    MAX_QUANTITE,
    produit.maxParCommande ?? MAX_QUANTITE,
  );

  function choisir(option: OptionVitrine, valeur: string, coche: boolean) {
    setAjoute(false);
    setChoix((actuel) => {
      const precedentes = actuel[option.id]?.valeurs ?? [];
      const valeurs =
        option.type === "single"
          ? coche
            ? [valeur]
            : []
          : coche
            ? [...precedentes, valeur]
            : precedentes.filter((id) => id !== valeur);
      return { ...actuel, [option.id]: { option: option.id, valeurs } };
    });
  }

  function ecrire(option: OptionVitrine, texte: string) {
    setAjoute(false);
    setChoix((actuel) => ({
      ...actuel,
      [option.id]: { option: option.id, valeurs: [], texte },
    }));
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(evenement) => {
        evenement.preventDefault();
        setTentative(true);
        if (verification.probleme) return;
        modifier((lignes) => ajouterLigne(lignes, produit.id, liste, quantite));
        setAjoute(true);
        setChoix({});
        setQuantite(1);
        setTentative(false);
      }}
    >
      {produit.options.map((option) => (
        <fieldset
          key={option.id}
          className="sl-carte flex flex-col gap-2.5 p-4"
        >
          <legend className="float-left mb-1 flex w-full flex-wrap items-center gap-2">
            <span className="font-display text-xl font-bold text-heading">
              {option.nom}
            </span>
            {option.obligatoire ? (
              <Badge ton="beurre" className="ml-auto">
                Obligatoire
              </Badge>
            ) : null}
            <span className="w-full text-sm text-text-muted">
              {aide(option)}
            </span>
          </legend>
          {option.type === "text" ? (
            <Input
              aria-label={option.nom}
              maxLength={option.longueurMax ?? LONGUEUR_TEXTE_PAR_DEFAUT}
              value={choix[option.id]?.texte ?? ""}
              onChange={(evenement) => ecrire(option, evenement.target.value)}
            />
          ) : (
            <div className="flex flex-col gap-2">
              {option.valeurs.map((valeur) => {
                const coche =
                  choix[option.id]?.valeurs.includes(valeur.id) ?? false;
                return (
                  <label
                    key={valeur.id}
                    className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-input border-[1.5px] border-border-soft bg-surface-raised px-3.5 text-text transition-colors hover:border-border has-[:checked]:border-heading has-[:checked]:bg-[color-mix(in_srgb,var(--primary)_32%,var(--surface-raised))] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-55 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
                  >
                    <span className="flex items-center gap-2.5 font-semibold">
                      <input
                        type={option.type === "single" ? "radio" : "checkbox"}
                        name={`option-${option.id}`}
                        value={valeur.id}
                        checked={coche}
                        disabled={!valeur.disponible}
                        onChange={(evenement) =>
                          choisir(option, valeur.id, evenement.target.checked)
                        }
                        className="size-5 shrink-0 accent-[var(--heading)] focus-visible:outline-none"
                      />
                      {valeur.libelle}
                      {!valeur.disponible ? (
                        <Badge ton="indisponible">Épuisé</Badge>
                      ) : null}
                    </span>
                    {supplement(valeur.supplement) ? (
                      <span className="text-sm font-bold text-price tabular-nums">
                        {supplement(valeur.supplement)}
                      </span>
                    ) : null}
                  </label>
                );
              })}
              {option.type === "single" &&
              !option.obligatoire &&
              (choix[option.id]?.valeurs.length ?? 0) > 0 ? (
                <Button
                  variante="fantome"
                  taille="sm"
                  className="self-start"
                  onClick={() => choisir(option, "", false)}
                >
                  Retirer ce choix
                </Button>
              ) : null}
            </div>
          )}
        </fieldset>
      ))}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="font-bold text-on-bg" id="quantite-libelle">
          Quantité
        </span>
        <Quantite
          valeur={quantite}
          min={1}
          max={plafond}
          libelle="quantite-libelle"
          onChange={setQuantite}
        />
        {produit.maxParCommande ? (
          <span className="text-sm text-on-bg-muted">
            {produit.maxParCommande} au plus par commande
          </span>
        ) : null}
      </div>

      {tentative && verification.probleme ? (
        <Alert ton="erreur">{verification.probleme}</Alert>
      ) : null}

      <Button
        type="submit"
        taille="lg"
        className="w-full justify-between sm:w-auto sm:justify-center"
      >
        <span className="inline-flex items-center gap-2">
          <ShoppingBag aria-hidden className="size-5" />
          Ajouter au panier
        </span>
        <span className="tabular-nums">
          {formaterPrix(verification.unitaire * quantite)}
        </span>
      </Button>

      {ajoute ? (
        <Alert ton="succes" aria-live="polite" className="sl-apparition">
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-bold">Ajouté au panier.</span>
            <Link
              href={`/${slug}/panier`}
              className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
            >
              Voir le panier
            </Link>
            <Link
              href={`/${slug}`}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              Continuer mes achats
            </Link>
          </span>
        </Alert>
      ) : null}
    </form>
  );
}
