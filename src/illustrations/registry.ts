export const CATEGORIES_ILLUSTRATION = {
  boulangerie: { label: "Boulangerie", parDefaut: "baguette_classic" },
  viennoiseries: { label: "Viennoiseries", parDefaut: "croissant_classic" },
  patisseries: { label: "Pâtisseries", parDefaut: "eclair_chocolat" },
  gateaux: { label: "Gâteaux et commandes spéciales", parDefaut: "gateau_anniversaire" },
  snacking: { label: "Snacking", parDefaut: "sandwich" },
  boissons: { label: "Boissons", parDefaut: "cafe" },
} as const;

export type CategorieIllustration = keyof typeof CATEGORIES_ILLUSTRATION;

type Entree = { label: string; categorie: CategorieIllustration; tags?: string[]; aliases?: string[] };

const ENTREES = {
  baguette_classic: { label: "Baguette", categorie: "boulangerie", tags: ["pain"], aliases: ["baguette", "ficelle"] },
  baguette_tradition: { label: "Baguette tradition", categorie: "boulangerie", tags: ["pain"], aliases: ["tradition"] },
  pain_campagne: { label: "Pain de campagne", categorie: "boulangerie", tags: ["pain"], aliases: ["boule", "miche"] },
  pain_complet: { label: "Pain complet", categorie: "boulangerie", tags: ["pain"] },
  pain_cereales: { label: "Pain aux céréales", categorie: "boulangerie", tags: ["pain"], aliases: ["pain_graines"] },
  pain_seigle: { label: "Pain de seigle", categorie: "boulangerie", tags: ["pain"] },
  pain_mie: { label: "Pain de mie", categorie: "boulangerie", tags: ["pain"] },
  petit_pain: { label: "Petit pain", categorie: "boulangerie", tags: ["pain"], aliases: ["pain_individuel"] },
  croissant_classic: { label: "Croissant", categorie: "viennoiseries", aliases: ["croissant", "croissant_amandes"] },
  pain_chocolat: { label: "Pain au chocolat", categorie: "viennoiseries", aliases: ["chocolatine"] },
  pain_raisins: { label: "Pain aux raisins", categorie: "viennoiseries", aliases: ["escargot"] },
  brioche: { label: "Brioche", categorie: "viennoiseries", aliases: ["brioche_tressee"] },
  brioche_individuelle: { label: "Brioche individuelle", categorie: "viennoiseries", aliases: ["brioche_sucre"] },
  chausson_pommes: { label: "Chausson aux pommes", categorie: "viennoiseries", aliases: ["chausson"] },
  chouquette: { label: "Chouquettes", categorie: "viennoiseries" },
  pain_suisse: { label: "Pain suisse", categorie: "viennoiseries", aliases: ["suisse"] },
  eclair_chocolat: { label: "Éclair au chocolat", categorie: "patisseries", aliases: ["eclair"] },
  eclair_cafe: { label: "Éclair au café", categorie: "patisseries" },
  millefeuille: { label: "Millefeuille", categorie: "patisseries" },
  flan: { label: "Flan pâtissier", categorie: "patisseries", aliases: ["flan_patissier"] },
  tarte_fraises: { label: "Tarte aux fraises", categorie: "patisseries", aliases: ["tarte_fruits", "tarte_familiale", "tartelette"] },
  tarte_citron: { label: "Tarte au citron", categorie: "patisseries", aliases: ["tarte_citron_meringuee"] },
  macaron: { label: "Macaron", categorie: "patisseries", aliases: ["macarons"] },
  paris_brest: { label: "Paris-brest", categorie: "patisseries" },
  religieuse: { label: "Religieuse", categorie: "patisseries" },
  opera: { label: "Opéra", categorie: "patisseries" },
  entremets: { label: "Entremets", categorie: "patisseries", aliases: ["gateau_individuel"] },
  donut: { label: "Donut", categorie: "patisseries", aliases: ["beignet"] },
  cookie: { label: "Cookie", categorie: "patisseries" },
  brownie: { label: "Brownie", categorie: "patisseries" },
  cupcake: { label: "Cupcake", categorie: "patisseries", aliases: ["muffin"] },
  gateau_anniversaire: { label: "Gâteau d'anniversaire", categorie: "gateaux", aliases: ["gateau"] },
  number_cake: { label: "Number cake", categorie: "gateaux", aliases: ["letter_cake"] },
  piece_montee: { label: "Pièce montée", categorie: "gateaux", aliases: ["croquembouche"] },
  galette_rois: { label: "Galette des rois", categorie: "gateaux", tags: ["saison"] },
  buche_noel: { label: "Bûche de Noël", categorie: "gateaux", tags: ["saison"] },
  sandwich: { label: "Sandwich", categorie: "snacking", aliases: ["panini", "jambon_beurre"] },
  quiche: { label: "Quiche", categorie: "snacking", aliases: ["tarte_salee"] },
  croque_monsieur: { label: "Croque-monsieur", categorie: "snacking" },
  pizza: { label: "Pizza", categorie: "snacking", aliases: ["part_pizza"] },
  salade: { label: "Salade", categorie: "snacking" },
  cafe: { label: "Café", categorie: "boissons", aliases: ["expresso"] },
  cappuccino: { label: "Cappuccino", categorie: "boissons", aliases: ["latte", "cafe_creme"] },
  the: { label: "Thé", categorie: "boissons", aliases: ["infusion"] },
  jus_orange: { label: "Jus d'orange", categorie: "boissons", aliases: ["jus"] },
  chocolat_chaud: { label: "Chocolat chaud", categorie: "boissons" },
  eau: { label: "Eau", categorie: "boissons" },
  soda: { label: "Soda", categorie: "boissons", aliases: ["canette"] },
} as const satisfies Record<string, Entree>;

export type IllustrationId = keyof typeof ENTREES;

export type Illustration = Entree & { id: IllustrationId; src: string };

export const ILLUSTRATIONS: Record<IllustrationId, Illustration> = Object.fromEntries(
  Object.entries(ENTREES).map(([id, entree]) => [
    id,
    { ...entree, id, src: `/illustrations/${entree.categorie}/${id}.webp` },
  ]),
) as Record<IllustrationId, Illustration>;

const ALIAS = new Map<string, IllustrationId>(
  Object.values(ILLUSTRATIONS).flatMap((illustration) =>
    (illustration.aliases ?? []).map((alias) => [alias, illustration.id] as const),
  ),
);

export function estIllustrationId(valeur: string): valeur is IllustrationId {
  return Object.hasOwn(ILLUSTRATIONS, valeur);
}

export function trouverIllustration(valeur: string | null | undefined): Illustration | null {
  if (!valeur) return null;
  if (estIllustrationId(valeur)) return ILLUSTRATIONS[valeur];
  const alias = ALIAS.get(valeur);
  return alias ? ILLUSTRATIONS[alias] : null;
}

export function listerIllustrations() {
  return Object.values(ILLUSTRATIONS);
}
