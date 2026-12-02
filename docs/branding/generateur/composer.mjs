import { fileURLToPath } from "node:url";
import { C, anneau, cadrer, svg, cercleIrregulier, feston, lisse, noeud, r1, ruban, sans, serif, serifItalique, texte, texteEnArc, mkdirSync, writeFileSync } from "./logos.mjs";

const SORTIE = fileURLToPath(new URL("../../../public/branding/logos", import.meta.url));
mkdirSync(SORTIE, { recursive: true });

/** Ruban plus clair pour les fonds foncés : le bordeaux disparaît sur le chocolat. */
const RUBAN_INVERSE = { face: "#C08A93", envers: "#A06F78" };

function inverser(contenu) {
  return contenu
    .replaceAll(C.chocolat, C.creme)
    .replaceAll(C.framboiseOmbre, RUBAN_INVERSE.envers)
    .replaceAll(C.framboise, RUBAN_INVERSE.face);
}

/** « Sweet » en romain, « Link » en italique : la signature du site. */
function signature(taille) {
  const romain = texte("Sweet", taille, { espacement: -0.005 });
  const italique = texte("Link", taille, { police: serifItalique, espacement: -0.005 });
  const decalage = [..."Sweet "].reduce((x, c) => x + serif.charToGlyph(c).advanceWidth, 0) * (taille / serif.unitsPerEm) * 0.98;
  const x1 = romain.x1;
  const x2 = decalage + italique.x2;
  return {
    x1,
    y1: Math.min(romain.y1, italique.y1),
    y2: Math.max(romain.y2, italique.y2),
    largeur: x2 - x1,
    milieuEspace: (romain.x2 + decalage + italique.x1) / 2 - x1,
    placer: (x, base, couleur) =>
      `<g fill="${couleur}" transform="translate(${r1(x - x1)} ${r1(base)})"><path d="${romain.d}"/><path transform="translate(${r1(decalage)} 0)" d="${italique.d}"/></g>`,
  };
}

/** Deux lignes centrées : « Sweet » puis « Link » en italique. */
function signatureEmpilee(cx, base, taille, interligne, couleur) {
  const romain = texte("Sweet", taille, { espacement: -0.005 });
  const italique = texte("Link", taille, { police: serifItalique, espacement: -0.005 });
  return (
    `<path fill="${couleur}" transform="translate(${r1(cx - romain.x1 - romain.largeur / 2)} ${r1(base)})" d="${romain.d}"/>` +
    `<path fill="${couleur}" transform="translate(${r1(cx - italique.x1 - italique.largeur / 2)} ${r1(base + interligne)})" d="${italique.d}"/>`
  );
}

function boucleNoeud(x, y, options, rotation = 0) {
  const { boucles, coeur } = noeud(options);
  return `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${rotation})">${boucles}${coeur}</g>`;
}

function petitNoeud(x, y, echelle, queue = 70) {
  const queues = [-1, 1]
    .map((s) =>
      ruban(
        lisse([
          [x + s * 3 * echelle, y],
          [x + s * 10 * echelle, y + queue * 0.45 * echelle],
          [x + s * 22 * echelle, y + queue * 0.78 * echelle],
          [x + s * 34 * echelle, y + queue * echelle],
        ]),
        { largeur: (u) => (8 + u * 3) * echelle, revers: () => true, coupeFin: true },
      ),
    )
    .join("");
  return queues + boucleNoeud(x, y, { envergure: 78 * echelle, hauteur: 46 * echelle, epaisseur: 12 * echelle });
}

/* ---------- A. Logo principal ---------- */
export async function principal({ inverse = false } = {}) {
  const taille = 300;
  const s = signature(taille);
  const W = s.largeur;
  const K = [s.milieuEspace, s.y1 - 70];

  const queueGauche = ruban(
    lisse([
      K,
      [K[0] - 40, K[1] + 50],
      [K[0] - 170, K[1] + 70],
      [W * 0.16, K[1] + 30],
      [-40, K[1] + 70],
      [-70, -120],
      [-40, 40],
      [60, 70],
    ]),
    { largeur: (u) => 11 - u * 5, torsions: [0.3, 0.74], douceur: 0.05, coupeFin: true },
  );
  const queueDroite = ruban(
    lisse([
      K,
      [K[0] + 40, K[1] + 50],
      [K[0] + 170, K[1] + 65],
      [W * 0.86, K[1] + 35],
      [W + 30, K[1] + 75],
      [W + 60, -110],
    ]),
    { largeur: (u) => 11 - u * 5, torsions: [0.42], douceur: 0.05, coupeFin: true },
  );

  const contenu =
    queueGauche + queueDroite + s.placer(0, 0, C.chocolat) + boucleNoeud(K[0], K[1], { envergure: 118, hauteur: 70, epaisseur: 17 });
  return cadrer(inverse ? inverser(contenu) : contenu, "Sweet Link");
}

/* ---------- B. Macaron signature ---------- */
export async function macaron() {
  const cx = 500;
  const cy = 500;
  const bord = `<path fill="${C.chocolat}" d="${feston(cx, cy, 486, 44, 11, { irregularite: 0 })}"/>`;
  const fond = `<path fill="${C.creme}" d="${cercleIrregulier(cx, cy, 462, { irregularite: 0 })}"/>`;
  const filet = `<path fill="${C.framboise}" fill-rule="evenodd" d="${anneau(cx, cy, 436, 3, { irregularite: 0 })}"/>`;
  const pointilles = Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * Math.PI * 2;
    return `<circle cx="${r1(cx + 418 * Math.cos(a))}" cy="${r1(cy + 418 * Math.sin(a))}" r="2.6"/>`;
  }).join("");

  const lettres = signatureEmpilee(cx, 502, 232, 188, C.chocolat);
  const arc = texteEnArc("CLICK & COLLECT · ARTISANS", 33, 364, cx, cy, { police: sans, approche: 0.28 });
  const etoile = (a) => {
    const x = cx + 352 * Math.cos(a);
    const y = cy + 352 * Math.sin(a);
    return `<path fill="${C.framboise}" d="M${r1(x)} ${r1(y - 10)}Q${r1(x + 2)} ${r1(y - 2)} ${r1(x + 10)} ${r1(y)}Q${r1(x + 2)} ${r1(y + 2)} ${r1(x)} ${r1(y + 10)}Q${r1(x - 2)} ${r1(y + 2)} ${r1(x - 10)} ${r1(y)}Q${r1(x - 2)} ${r1(y - 2)} ${r1(x)} ${r1(y - 10)}Z"/>`;
  };

  const contenu =
    bord +
    fond +
    filet +
    `<g fill="${C.rose}">${pointilles}</g>` +
    lettres +
    `<g fill="${C.encreDouce}">${arc.svg}</g>` +
    etoile(arc.angleDebut + 0.12) +
    etoile(arc.angleFin - 0.12) +
    petitNoeud(cx, 196, 1.3);
  return cadrer(contenu, "Sweet Link — macaron signature", 0.015);
}

/* ---------- Favicon ---------- */
export async function favicon() {
  const cx = 256;
  const cy = 256;
  const bord = `<path fill="${C.chocolat}" d="${feston(cx, cy, 252, 26, 10, { irregularite: 0 })}"/>`;
  const romain = texte("S", 340);
  const italique = texte("L", 340, { police: serifItalique });
  const ecart = -6;
  const largeur = romain.largeur + ecart + italique.largeur;
  const hauteur = -Math.min(romain.y1, italique.y1);
  const x0 = cx - largeur / 2;
  const base = cy + hauteur / 2 - 2;
  const lettres =
    `<path fill="${C.creme}" transform="translate(${r1(x0 - romain.x1)} ${r1(base)})" d="${romain.d}"/>` +
    `<path fill="${C.creme}" transform="translate(${r1(x0 + romain.largeur + ecart - italique.x1)} ${r1(base)})" d="${italique.d}"/>`;
  return svg(512, 512, bord + lettres, "Sweet Link");
}

/* ---------- C. Logo horizontal ---------- */
export async function horizontal({ inverse = false } = {}) {
  const taille = 300;
  const s = signature(taille);
  const W = s.largeur;
  const trait = ruban(
    lisse([
      [-50, 40],
      [W * 0.12, 92],
      [W * 0.4, 116],
      [W * 0.66, 76],
      [W * 0.88, 100],
      [W + 40, 50],
    ]),
    {
      largeur: (u) => 11 * Math.max(0.3, Math.pow(Math.sin(Math.PI * u), 0.4)),
      torsions: [0.27, 0.71],
      douceur: 0.045,
      coupeDebut: true,
      coupeFin: true,
    },
  );
  const contenu = trait + s.placer(0, 0, C.chocolat);
  return cadrer(inverse ? inverser(contenu) : contenu, "Sweet Link");
}

/* ---------- D. Ticket artisan ---------- */
function cartouche(x0, y0, x1, y1, r) {
  return (
    `M${r1(x0 + r)} ${r1(y0)}H${r1(x1 - r)}A${r1(r)} ${r1(r)} 0 0 0 ${r1(x1)} ${r1(y0 + r)}` +
    `V${r1(y1 - r)}A${r1(r)} ${r1(r)} 0 0 0 ${r1(x1 - r)} ${r1(y1)}H${r1(x0 + r)}` +
    `A${r1(r)} ${r1(r)} 0 0 0 ${r1(x0)} ${r1(y1 - r)}V${r1(y0 + r)}A${r1(r)} ${r1(r)} 0 0 0 ${r1(x0 + r)} ${r1(y0)}Z`
  );
}

export async function ticket() {
  const L = 1100;
  const H = 720;
  const r = 90;
  const cadre = (i) => cartouche(i, i, L - i, H - i, r + i * 0.6);
  const losange = (x, y, t) =>
    `<path fill="${C.framboise}" d="M${r1(x)} ${r1(y - t)}L${r1(x + t * 0.62)} ${r1(y)}L${r1(x)} ${r1(y + t)}L${r1(x - t * 0.62)} ${r1(y)}Z"/>`;

  const contenu =
    `<path fill="${C.chocolat}" d="${cadre(0)}"/>` +
    `<path fill="${C.creme}" d="${cadre(9)}"/>` +
    `<path fill="none" stroke="${C.framboise}" stroke-width="3" d="${cadre(30)}"/>` +
    `<path fill="none" stroke="${C.rose}" stroke-width="2.5" stroke-dasharray="1 11" stroke-linecap="round" d="${cadre(44)}"/>` +
    losange(30, H / 2, 14) +
    losange(L - 30, H / 2, 14) +
    signatureEmpilee(L / 2, 362, 250, 206, C.chocolat) +
    petitNoeud(L / 2, 6, 1.5, 80);
  return cadrer(contenu, "Sweet Link — ticket artisan", 0.02);
}

const fichiers = {
  "sweet-link-primary": await principal(),
  "sweet-link-primary-inverse": await principal({ inverse: true }),
  "sweet-link-seal": await macaron(),
  "sweet-link-horizontal": await horizontal(),
  "sweet-link-horizontal-inverse": await horizontal({ inverse: true }),
  "sweet-link-ticket": await ticket(),
  "sweet-link-favicon": await favicon(),
};
for (const [nom, contenu] of Object.entries(fichiers)) writeFileSync(`${SORTIE}/${nom}.svg`, contenu);
