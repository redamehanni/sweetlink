import { libelleFenetre } from "@/features/campagnes/affichage";
import type { Intention } from "@/features/campagnes/intentions";
import { formaterPrix } from "@/features/catalogue/prix";
import { resolveProductVisual, type ProduitVisuel } from "@/illustrations/resolve-visual";

export const LARGEUR_VISUEL = 1080;
export const HAUTEUR_VISUEL = 1920;
export const ARTICLES_AFFICHES = 4;

export type OffrePourVisuel = {
  slug: string;
  nom: string;
  intention: Intention;
  retraitDebut: string;
  retraitFin: string;
  placesLimite: number | null;
  articles: { produitId: string; prix: number; prixHabituel: number }[];
};

export type BoutiquePourVisuel = {
  slug: string;
  nom: string;
  fuseau: string;
  ville: string | null;
  /** Produits visibles, dans l’ordre de la vitrine. */
  produits: Map<string, { nom: string } & ProduitVisuel>;
};

export type ArticleVisuel = {
  nom: string;
  prix: string;
  prixHabituel: string;
  /** Chemin du sticker sous `public/`. */
  sticker: string;
};

export type ModeleVisuel = {
  intention: Intention;
  titre: string;
  accroche: string;
  nom: string;
  boutique: string;
  ville: string | null;
  retrait: string;
  /** Plus forte remise affichée ; `jusqua` quand les remises diffèrent d’un produit à l’autre. */
  reduction: { pourcentage: number; jusqua: boolean } | null;
  articles: ArticleVisuel[];
  autres: number;
  /** Adresse de la boutique puis chemin de l’offre, affichés sur deux lignes. */
  lien: { boutique: string; offre: string };
};

const ACCROCHES: Record<Intention, string> = {
  unsold: "Les derniers de la journée, à prix doux",
  happy_hour: "Un prix doux, le temps d’un créneau",
  first_buyers: "Premières commandes, premiers servis",
};

function titre(offre: OffrePourVisuel): string {
  if (offre.intention === "unsold") return "Derniers du jour";
  if (offre.intention === "happy_hour") return "Happy hour";
  return offre.placesLimite ? `Pour les ${offre.placesLimite} premiers` : "Pour les premiers";
}

/** Les polices du visuel n’ont pas l’espace fine insécable de `Intl`. */
function prix(centimes: number): string {
  return formaterPrix(centimes).replace(/[\u202f\u00a0]/g, " ");
}

/**
 * Données affichées sur le visuel, tirées de l’offre publiée telle qu’en base.
 * Aucune valeur ne dépend de l’heure de génération : la même offre donne
 * toujours la même image.
 */
export function modeleVisuel(offre: OffrePourVisuel, boutique: BoutiquePourVisuel, origine: string): ModeleVisuel {
  const rangs = new Map([...boutique.produits.keys()].map((id, rang) => [id, rang]));
  const tries = [...offre.articles].sort(
    (a, b) => (rangs.get(a.produitId) ?? Infinity) - (rangs.get(b.produitId) ?? Infinity),
  );
  const articles = tries.flatMap((article) => {
    const produit = boutique.produits.get(article.produitId);
    if (!produit) return [];
    const visuel = resolveProductVisual(produit, "illustrations");
    const sticker = visuel.type === "illustration" ? visuel.illustration.src : "";
    return [{ ...article, nom: produit.nom, sticker }];
  });

  const reductions = articles
    .filter((article) => article.prixHabituel > 0)
    .map((article) => Math.round((1 - article.prix / article.prixHabituel) * 100));
  const plusForte = reductions.length > 0 ? Math.max(...reductions) : 0;

  return {
    intention: offre.intention,
    titre: titre(offre),
    accroche: ACCROCHES[offre.intention],
    nom: offre.nom,
    boutique: boutique.nom,
    ville: boutique.ville,
    retrait: libelleFenetre(
      { intent: offre.intention, pickup_starts_at: offre.retraitDebut, pickup_ends_at: offre.retraitFin },
      boutique.fuseau,
      new Date(0),
    ).replace(/(\d) h\b/g, "$1\u00a0h"),
    reduction:
      plusForte > 0 ? { pourcentage: plusForte, jusqua: reductions.some((valeur) => valeur !== plusForte) } : null,
    articles: articles.slice(0, ARTICLES_AFFICHES).map((article) => ({
      nom: article.nom,
      prix: prix(article.prix),
      prixHabituel: prix(article.prixHabituel),
      sticker: article.sticker,
    })),
    autres: Math.max(0, articles.length - ARTICLES_AFFICHES),
    lien: {
      boutique: `${origine.replace(/^https?:\/\//, "").replace(/\/+$/, "")}/${boutique.slug}`,
      offre: `/offre/${offre.slug}`,
    },
  };
}
