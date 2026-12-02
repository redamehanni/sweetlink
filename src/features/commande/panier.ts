import { z } from "zod";
import type { OptionVitrine, ProduitVitrine } from "@/features/boutique/types";

export const MAX_LIGNES = 30;
export const MAX_QUANTITE = 99;
export const LONGUEUR_TEXTE_PAR_DEFAUT = 200;

export const choixSchema = z.strictObject({
  option: z.uuid(),
  valeurs: z.array(z.uuid()).max(30).default([]),
  texte: z.string().max(500).optional(),
});

export const lignePanierSchema = z.strictObject({
  cle: z.string().max(2000),
  produitId: z.uuid(),
  quantite: z.number().int().min(1).max(MAX_QUANTITE),
  options: z.array(choixSchema).max(20),
});

export const panierSchema = z.array(lignePanierSchema).max(MAX_LIGNES);

export type ChoixOption = z.infer<typeof choixSchema>;
export type LignePanier = z.infer<typeof lignePanierSchema>;

// Deux ajouts du même produit avec les mêmes choix se regroupent sur une ligne.
export function cleLigne(produitId: string, options: ChoixOption[]): string {
  const normalises = options
    .map((choix) => ({
      option: choix.option,
      valeurs: [...choix.valeurs].sort(),
      texte: choix.texte?.trim() || undefined,
    }))
    .filter((choix) => choix.valeurs.length > 0 || choix.texte)
    .sort((a, b) => a.option.localeCompare(b.option));
  return JSON.stringify([produitId, normalises]);
}

export function nettoyerChoix(options: ChoixOption[]): ChoixOption[] {
  return options
    .map((choix) => ({
      option: choix.option,
      valeurs: [...new Set(choix.valeurs)],
      ...(choix.texte?.trim() ? { texte: choix.texte.trim() } : {}),
    }))
    .filter((choix) => choix.valeurs.length > 0 || choix.texte);
}

function bornes(option: OptionVitrine): { min: number; max: number } {
  const min = option.obligatoire ? 1 : 0;
  if (option.type === "single") return { min, max: 1 };
  return { min: Math.max(min, option.min ?? 0), max: option.max ?? 100 };
}

export type Verification = { unitaire: number; probleme: string | null; resume: string[] };

// Mêmes règles que private.place_order, pour prévenir avant l'envoi.
// La base reste seule juge du prix et de la validité.
export function verifierChoix(produit: ProduitVitrine, choix: ChoixOption[]): Verification {
  let unitaire = produit.prix;
  const resume: string[] = [];
  const connues = new Set(produit.options.map((option) => option.id));
  const vues = new Set<string>();

  for (const element of choix) {
    if (!connues.has(element.option) || vues.has(element.option)) {
      return { unitaire, probleme: "Un choix ne correspond plus à ce produit.", resume };
    }
    vues.add(element.option);
  }

  for (const option of produit.options) {
    const element = choix.find((candidat) => candidat.option === option.id);

    if (option.type === "text") {
      const texte = element?.texte?.trim() ?? "";
      if (!texte && option.obligatoire) return { unitaire, probleme: `« ${option.nom} » est à compléter.`, resume };
      if (texte.length > (option.longueurMax ?? LONGUEUR_TEXTE_PAR_DEFAUT)) {
        return { unitaire, probleme: `« ${option.nom} » est trop long.`, resume };
      }
      if (texte) resume.push(`${option.nom} : « ${texte} »`);
      continue;
    }

    const valeurs = [...new Set(element?.valeurs ?? [])];
    const { min, max } = bornes(option);
    if (valeurs.length < min) {
      return { unitaire, probleme: min > 1 ? `Choisissez au moins ${min} « ${option.nom} ».` : `Choisissez « ${option.nom} ».`, resume };
    }
    if (valeurs.length > max) return { unitaire, probleme: `${max} choix au plus pour « ${option.nom} ».`, resume };

    const libelles: string[] = [];
    for (const id of valeurs) {
      const valeur = option.valeurs.find((candidat) => candidat.id === id);
      if (!valeur || !valeur.disponible) {
        return { unitaire, probleme: `Un choix de « ${option.nom} » n’est plus disponible.`, resume };
      }
      unitaire += valeur.supplement;
      libelles.push(valeur.libelle);
    }
    if (libelles.length > 0) resume.push(`${option.nom} : ${libelles.join(", ")}`);
  }

  return { unitaire: Math.max(unitaire, 0), probleme: null, resume };
}

export type LigneCalculee = {
  ligne: LignePanier;
  produit: ProduitVitrine | null;
  unitaire: number;
  /** Prix unitaire hors offre, suppléments compris. */
  habituel: number;
  enOffre: boolean;
  total: number;
  resume: string[];
  probleme: string | null;
};

export type ArticleEnOffre = { prix: number; restant: number | null; maxParCommande: number | null };

/** Prix d’une ligne en offre, comme private.place_order : base remplacée, suppléments gardés, plafonné au prix habituel. */
export function prixEnOffre(article: ArticleEnOffre, produit: ProduitVitrine, habituel: number): number {
  const supplements = habituel - produit.prix;
  return Math.max(0, Math.min(article.prix + supplements, habituel));
}

export function calculerPanier(
  produits: Map<string, ProduitVitrine>,
  lignes: LignePanier[],
  offre?: Map<string, ArticleEnOffre> | null,
) {
  const quantitesParProduit = new Map<string, number>();
  for (const ligne of lignes) {
    quantitesParProduit.set(ligne.produitId, (quantitesParProduit.get(ligne.produitId) ?? 0) + ligne.quantite);
  }

  const calculees: LigneCalculee[] = lignes.map((ligne) => {
    const produit = produits.get(ligne.produitId) ?? null;
    if (!produit) {
      return {
        ligne,
        produit,
        unitaire: 0,
        habituel: 0,
        enOffre: false,
        total: 0,
        resume: [],
        probleme: "Ce produit n’est plus proposé.",
      };
    }
    const verification = verifierChoix(produit, ligne.options);
    const quantiteTotale = quantitesParProduit.get(ligne.produitId) ?? 0;
    const article = offre?.get(produit.id) ?? null;
    const unitaire = article ? prixEnOffre(article, produit, verification.unitaire) : verification.unitaire;
    const probleme =
      verification.probleme ??
      (produit.maxParCommande !== null && quantiteTotale > produit.maxParCommande
        ? `${produit.maxParCommande} au plus par commande.`
        : null) ??
      (article?.maxParCommande != null && quantiteTotale > article.maxParCommande
        ? `${article.maxParCommande} au plus avec l’offre.`
        : null) ??
      (article?.restant != null && quantiteTotale > article.restant
        ? article.restant === 0
          ? "Plus de pièce au prix de l’offre."
          : `Plus que ${article.restant} au prix de l’offre.`
        : null);
    return {
      ligne,
      produit,
      unitaire,
      habituel: verification.unitaire,
      enOffre: article !== null,
      total: unitaire * ligne.quantite,
      resume: verification.resume,
      probleme,
    };
  });

  return {
    lignes: calculees,
    total: calculees.reduce((somme, ligne) => somme + (ligne.probleme ? 0 : ligne.total), 0),
    nombre: calculees.reduce((somme, ligne) => somme + ligne.ligne.quantite, 0),
    valide: calculees.length > 0 && calculees.every((ligne) => !ligne.probleme),
  };
}

export function ajouterLigne(lignes: LignePanier[], produitId: string, options: ChoixOption[], quantite: number): LignePanier[] {
  const propres = nettoyerChoix(options);
  const cle = cleLigne(produitId, propres);
  const existante = lignes.find((ligne) => ligne.cle === cle);
  if (existante) {
    return lignes.map((ligne) =>
      ligne.cle === cle ? { ...ligne, quantite: Math.min(MAX_QUANTITE, ligne.quantite + quantite) } : ligne,
    );
  }
  if (lignes.length >= MAX_LIGNES) return lignes;
  return [...lignes, { cle, produitId, quantite: Math.min(MAX_QUANTITE, Math.max(1, quantite)), options: propres }];
}

export function changerQuantite(lignes: LignePanier[], cle: string, quantite: number): LignePanier[] {
  if (quantite <= 0) return lignes.filter((ligne) => ligne.cle !== cle);
  return lignes.map((ligne) => (ligne.cle === cle ? { ...ligne, quantite: Math.min(MAX_QUANTITE, quantite) } : ligne));
}

export function lireStockage(texte: string | null): LignePanier[] {
  if (!texte) return [];
  try {
    const brut: unknown = JSON.parse(texte);
    const resultat = panierSchema.safeParse(brut);
    return resultat.success ? resultat.data : [];
  } catch {
    return [];
  }
}
