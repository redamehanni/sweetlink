"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import type { ArticleEnOffre } from "@/features/commande/panier";

const EVENEMENT = "sweetlink:offre";
const IDENTIFIANT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Prix affichés hors du panier ; le panier relit l’offre en base et la base reste seule juge. */
export type ArticleRetenu = { produitId: string; prix: number; maxParCommande: number | null };

export type OffreRetenue = { id: string; articles: Map<string, ArticleEnOffre> };

function cleStockage(businessId: string) {
  return `sweetlink:offre:${businessId}`;
}

function analyser(texte: string | null): (OffreRetenue & { expire: number }) | null {
  if (!texte) return null;
  try {
    const brut: unknown = JSON.parse(texte);
    if (typeof brut !== "object" || brut === null) return null;
    const { id, expire, articles } = brut as { id?: unknown; expire?: unknown; articles?: unknown };
    if (typeof id !== "string" || !IDENTIFIANT.test(id) || typeof expire !== "string") return null;
    const lus = Array.isArray(articles) ? articles : [];
    return {
      id,
      expire: Date.parse(expire),
      articles: new Map(
        lus
          .filter(
            (article): article is ArticleRetenu =>
              typeof article?.produitId === "string" && Number.isInteger(article?.prix) && article.prix >= 0,
          )
          .map((article) => [
            article.produitId,
            {
              prix: article.prix,
              restant: null,
              maxParCommande: Number.isInteger(article.maxParCommande) ? article.maxParCommande : null,
            },
          ]),
      ),
    };
  } catch {
    return null;
  }
}

/** Offre retenue, ou `null` si absente, illisible ou terminée. */
export function lireOffreRetenue(texte: string | null, maintenant: number): OffreRetenue | null {
  const offre = analyser(texte);
  if (!offre || !(offre.expire > maintenant)) return null;
  return { id: offre.id, articles: offre.articles };
}

/** Texte stocké, seulement si l’offre n’est pas terminée. */
function lireTexte(businessId: string): string | null {
  try {
    const texte = window.localStorage.getItem(cleStockage(businessId));
    return lireOffreRetenue(texte, Date.now()) ? texte : null;
  } catch {
    return null;
  }
}

function ecrire(businessId: string, valeur: { id: string; expire: string; articles: ArticleRetenu[] } | null) {
  try {
    if (valeur) window.localStorage.setItem(cleStockage(businessId), JSON.stringify(valeur));
    else window.localStorage.removeItem(cleStockage(businessId));
  } catch {
    // Navigation privée stricte : l’offre reste affichée sur sa page, sans mémoire.
  }
  window.dispatchEvent(new Event(EVENEMENT));
}

function abonner(rappel: () => void) {
  window.addEventListener("storage", rappel);
  window.addEventListener(EVENEMENT, rappel);
  return () => {
    window.removeEventListener("storage", rappel);
    window.removeEventListener(EVENEMENT, rappel);
  };
}

export function useOffre(businessId: string) {
  const texte = useSyncExternalStore(
    abonner,
    () => lireTexte(businessId),
    () => null,
  );
  const offre = useMemo(() => analyser(texte), [texte]);
  const oublier = useCallback(() => ecrire(businessId, null), [businessId]);
  return { offreId: offre?.id ?? null, articles: offre?.articles ?? null, oublier };
}

/** Retient l’offre ouverte depuis son lien, jusqu’à sa fin. */
export function RetenirOffre({
  businessId,
  id,
  expire,
  articles,
}: {
  businessId: string;
  id: string;
  expire: string;
  articles: ArticleRetenu[];
}) {
  const charge = JSON.stringify(articles);
  useEffect(() => {
    ecrire(businessId, { id, expire, articles: JSON.parse(charge) as ArticleRetenu[] });
  }, [businessId, id, expire, charge]);
  return null;
}
