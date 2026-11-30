/*
 * Découpe les planches de stickers aquarelle (design/planches) en fichiers
 * WebP transparents rangés dans public/illustrations/<dossier>/<id>.webp.
 * Chaque planche est peinte sur un fond gris uni : le fond est retiré par
 * remplissage depuis les bords, puis chaque sticker est recadré.
 *
 * npm run stickers
 *
 * Les noms d'une planche suivent l'ordre de lecture (gauche à droite, ligne
 * par ligne). « _ » écarte un sticker raté.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { ILLUSTRATIONS } from "../src/illustrations/registry.ts";
import { DECORATIONS_AQUARELLE, OBJETS_AQUARELLE } from "../src/illustrations/decorations.ts";

const PLANCHES: [fichier: string, noms: string[]][] = [
  ["viennoiseries-1", ["croissant_classic", "pain_chocolat", "baguette_classic", "brioche_individuelle"]],
  ["viennoiseries-2", ["brioche", "pain_raisins", "_", "chouquette"]],
  ["boulangerie-1", ["pain_suisse", "baguette_tradition", "pain_campagne", "pain_complet"]],
  ["boulangerie-2", ["pain_cereales", "pain_seigle", "pain_mie", "petit_pain"]],
  ["patisseries-1", ["eclair_chocolat", "eclair_cafe", "millefeuille", "flan"]],
  ["patisseries-2", ["tarte_fraises", "tarte_citron", "macaron", "paris_brest"]],
  ["patisseries-3", ["religieuse", "opera", "entremets", "donut"]],
  ["patisseries-4", ["cookie", "brownie", "cupcake", "gateau_anniversaire"]],
  ["gateaux-1", ["number_cake", "piece_montee", "galette_rois", "buche_noel"]],
  ["snacking-1", ["sandwich", "quiche", "croque_monsieur", "pizza"]],
  ["boissons-1", ["salade", "jus_orange", "eau", "soda"]],
  ["boissons-2", ["cafe", "cappuccino", "the", "chocolat_chaud"]],
  ["objets-1", ["chausson_pommes", "sac_kraft", "boite_patisserie", "panier_osier"]],
  ["decorations-1", ["coeur", "etoile", "fleur", "ruban"]],
  ["decorations-2", ["epi_ble", "fraise", "fouet", "pepite"]],
  ["decorations-3", ["feuillage", "gypsophile", "cosmos", "cerises"]],
];

const TAILLE_MAX = 512;
const SEUIL_FOND = 34;
const MARGE = 10;
const RACINE = path.resolve(import.meta.dirname, "..");

function dossierDe(nom: string) {
  if (nom in ILLUSTRATIONS) return ILLUSTRATIONS[nom as keyof typeof ILLUSTRATIONS].categorie;
  if ((DECORATIONS_AQUARELLE as readonly string[]).includes(nom)) return "decorations";
  if ((OBJETS_AQUARELLE as readonly string[]).includes(nom)) return "objets";
  throw new Error(`Sticker sans dossier : ${nom}`);
}

async function decouper(fichier: string, noms: string[]) {
  const planche = path.join(RACINE, "design/planches", `${fichier}.jpg`);
  const { data, info } = await sharp(planche).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: l, height: h } = info;
  const n = l * h;

  const fond = [0, 0, 0];
  const coins = [0, l - 1, (h - 1) * l, n - 1];
  for (const i of coins) for (let c = 0; c < 3; c++) fond[c]! += data[i * 3 + c]! / coins.length;
  const ecart = (i: number) =>
    Math.hypot(data[i * 3]! - fond[0]!, data[i * 3 + 1]! - fond[1]!, data[i * 3 + 2]! - fond[2]!);
  const voisins = (i: number) => {
    const x = i % l;
    return [x > 0 ? i - 1 : -1, x < l - 1 ? i + 1 : -1, i - l, i + l].filter((j) => j >= 0 && j < n);
  };

  // 1. Fond : pixels proches du gris, reliés au bord.
  const estFond = new Uint8Array(n);
  const pile: number[] = [];
  for (let x = 0; x < l; x++) pile.push(x, (h - 1) * l + x);
  for (let y = 0; y < h; y++) pile.push(y * l, y * l + l - 1);
  while (pile.length) {
    const i = pile.pop()!;
    if (estFond[i] || ecart(i) > SEUIL_FOND) continue;
    estFond[i] = 1;
    pile.push(...voisins(i));
  }

  // 2. Trous : zones grises enfermées dans un sticker (entre deux tiges, anse de tasse).
  const vu = new Uint8Array(n);
  for (let depart = 0; depart < n; depart++) {
    if (estFond[depart] || vu[depart] || ecart(depart) > SEUIL_FOND / 2) continue;
    const zone: number[] = [];
    const file = [depart];
    vu[depart] = 1;
    while (file.length) {
      const i = file.pop()!;
      zone.push(i);
      for (const j of voisins(i)) {
        if (!vu[j] && !estFond[j] && ecart(j) <= SEUIL_FOND) {
          vu[j] = 1;
          file.push(j);
        }
      }
    }
    if (zone.length > 400) for (const i of zone) estFond[i] = 1;
  }

  // 3. Couche alpha, adoucie sur le liseré blanc.
  const blanc = Math.hypot(255 - fond[0]!, 255 - fond[1]!, 255 - fond[2]!);
  const rgba = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    const bord = !estFond[i] && voisins(i).some((j) => estFond[j]);
    rgba[i * 4] = bord ? 255 : data[i * 3]!;
    rgba[i * 4 + 1] = bord ? 255 : data[i * 3 + 1]!;
    rgba[i * 4 + 2] = bord ? 255 : data[i * 3 + 2]!;
    rgba[i * 4 + 3] = estFond[i] ? 0 : bord ? Math.round(Math.min(1, ecart(i) / blanc) * 255) : 255;
  }

  // 4. Composantes connexes : un sticker par composante assez grande.
  const etiquette = new Int32Array(n).fill(-1);
  type Boite = { id: number; x0: number; y0: number; x1: number; y1: number; aire: number };
  const boites: Boite[] = [];
  for (let depart = 0; depart < n; depart++) {
    if (estFond[depart] || etiquette[depart] !== -1) continue;
    const boite: Boite = { id: boites.length, x0: l, y0: h, x1: 0, y1: 0, aire: 0 };
    const file = [depart];
    etiquette[depart] = boite.id;
    while (file.length) {
      const i = file.pop()!;
      const x = i % l;
      const y = (i - x) / l;
      boite.aire++;
      boite.x0 = Math.min(boite.x0, x);
      boite.x1 = Math.max(boite.x1, x);
      boite.y0 = Math.min(boite.y0, y);
      boite.y1 = Math.max(boite.y1, y);
      for (const j of voisins(i)) {
        if (!estFond[j] && etiquette[j] === -1) {
          etiquette[j] = boite.id;
          file.push(j);
        }
      }
    }
    boites.push(boite);
  }

  const retenues = boites.filter((boite) => boite.aire > n * 0.004);
  if (retenues.length !== noms.length) {
    throw new Error(`${fichier} : ${retenues.length} stickers trouvés pour ${noms.length} noms.`);
  }
  const hauteurLigne = Math.max(...retenues.map((boite) => boite.y1 - boite.y0)) * 0.6;
  retenues.sort((a, b) => {
    const ecartLigne = (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2;
    if (Math.abs(ecartLigne) > hauteurLigne) return ecartLigne;
    return a.x0 + a.x1 - (b.x0 + b.x1);
  });

  for (const [rang, boite] of retenues.entries()) {
    const nom = noms[rang]!;
    if (nom === "_") continue;
    const largeur = boite.x1 - boite.x0 + 1;
    const hauteur = boite.y1 - boite.y0 + 1;
    const decoupe = Buffer.alloc(largeur * hauteur * 4);
    for (let y = 0; y < hauteur; y++) {
      for (let x = 0; x < largeur; x++) {
        const source = (boite.y0 + y) * l + boite.x0 + x;
        if (etiquette[source] === boite.id) rgba.copy(decoupe, (y * largeur + x) * 4, source * 4, source * 4 + 4);
      }
    }
    const dossier = path.join(RACINE, "public/illustrations", dossierDe(nom));
    mkdirSync(dossier, { recursive: true });
    await sharp(decoupe, { raw: { width: largeur, height: hauteur, channels: 4 } })
      .resize(TAILLE_MAX, TAILLE_MAX, { fit: "inside", withoutEnlargement: true })
      .extend({ top: MARGE, bottom: MARGE, left: MARGE, right: MARGE, background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 84, alphaQuality: 90, effort: 6 })
      .toFile(path.join(dossier, `${nom}.webp`));
  }
  console.log(`${fichier} : ${noms.filter((nom) => nom !== "_").join(", ")}`);
}

for (const [fichier, noms] of PLANCHES) await decouper(fichier, noms);
