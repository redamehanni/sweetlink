import { C, anneau, cadrer, svg, cercleIrregulier, feston, fraunces, lisse, noeud, r1, ruban, texte, texteEnArc, mkdirSync, writeFileSync } from "./logos.mjs";

const SORTIE = new URL("../../../public/branding/logos", import.meta.url).pathname;
mkdirSync(SORTIE, { recursive: true });

const recolorer = (svgMorceau, couleur) =>
  svgMorceau
    .replaceAll(C.framboise, couleur)
    .replaceAll(C.framboiseOmbre, couleur)
    .replaceAll(/<path fill="#F2D3D6"[^>]*\/>/g, "");

/** Queue du « k » : le pied de la jambe se relève, comme sur la planche. */
function queueK(xFinTexte, base, taille, encre) {
  const e = taille * 0.065;
  return recolorer(
    ruban(
      lisse([
        [xFinTexte - taille * 0.1, base - e * 0.45],
        [xFinTexte + taille * 0.02, base - taille * 0.02],
        [xFinTexte + taille * 0.1, base - taille * 0.1],
        [xFinTexte + taille * 0.13, base - taille * 0.23],
      ]),
      { largeur: (u) => e * (1 - u * 0.8), reflet: false },
    ),
    encre,
  );
}

function placerTexte(t, x, y, couleur) {
  return `<path transform="translate(${r1(x - t.x1)} ${r1(y)})" fill="${couleur}" d="${t.d}"/>`;
}

function mot(chaine, taille, x, base, encre, avecQueue) {
  const t = texte(chaine, taille);
  return {
    t,
    svg: placerTexte(t, x, base, encre) + (avecQueue ? queueK(x + t.largeur, base, taille, encre) : ""),
  };
}

function boucleNoeud(x, y, options, rotation = 0) {
  const { boucles, coeur } = noeud(options);
  return `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${rotation})">${boucles}${coeur}</g>`;
}

/* ---------- A. Logo principal ---------- */
export async function principal({ encre = C.chocolat } = {}) {
  const taille = 300;
  const base = 0;
  const { t, svg: lettres } = mot("sweet link", taille, 0, base, encre, true);
  const W = t.largeur;
  const K = [W * 0.53, t.y1 - 125];

  const queueGauche = ruban(
    lisse([
      K,
      [K[0] - 45, K[1] + 70],
      [K[0] - 190, K[1] + 95],
      [W * 0.2, K[1] + 40],
      [W * 0.03, K[1] + 70],
      [-75, base - 160],
      [-95, base - 20],
      [-40, base + 85],
      [90, base + 120],
    ]),
    { largeur: (u) => 23 - u * 8, torsions: [0.3, 0.74], douceur: 0.05, coupeFin: true },
  );
  const queueDroite = ruban(
    lisse([
      K,
      [K[0] + 50, K[1] + 70],
      [K[0] + 190, K[1] + 90],
      [W * 0.84, K[1] + 45],
      [W + 30, K[1] + 90],
      [W + 85, base - 170],
    ]),
    { largeur: (u) => 23 - u * 9, torsions: [0.42], douceur: 0.05, coupeFin: true },
  );

  const contenu =
    queueGauche + queueDroite + lettres + boucleNoeud(K[0], K[1], { envergure: 165, hauteur: 108, epaisseur: 34 });
  return cadrer(contenu, "Sweet Link");
}

/* ---------- B. Macaron signature ---------- */
function petitNoeud(x, y, echelle, queue = 70) {
  const queues = [-1, 1]
    .map((s) =>
      ruban(
        lisse([
          [x + s * 3 * echelle, y],
          [x + s * 12 * echelle, y + queue * 0.45 * echelle],
          [x + s * 26 * echelle, y + queue * 0.78 * echelle],
          [x + s * 40 * echelle, y + queue * echelle],
        ]),
        { largeur: (u) => (15 + u * 6) * echelle, revers: () => true, reflet: false, coupeFin: true },
      ),
    )
    .join("");
  return queues + boucleNoeud(x, y, { envergure: 92 * echelle, hauteur: 58 * echelle, epaisseur: 22 * echelle });
}

export async function macaron() {
  const cx = 500;
  const cy = 500;
  const bord = `<path fill="${C.framboise}" d="${feston(cx, cy, 482, 22, 24, { irregularite: 0.009 })}"/>`;
  const fond = `<path fill="${C.creme}" d="${cercleIrregulier(cx, cy, 428, { irregularite: 0.004, seed: 2.2 })}"/>`;
  const filet = `<path fill="${C.framboise}" fill-rule="evenodd" d="${anneau(cx, cy, 398, 7, { irregularite: 0.005, seed: 7.1 })}"/>`;
  const pointilles = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    return `<circle cx="${r1(cx + 378 * Math.cos(a))}" cy="${r1(cy + 378 * Math.sin(a))}" r="3.4"/>`;
  }).join("");

  const corps = 212;
  const sweet = texte("sweet", corps);
  const link = texte("link", corps);
  const baseSweet = 482;
  const baseLink = baseSweet + 178;
  const lettres =
    placerTexte(sweet, cx - sweet.largeur / 2, baseSweet, C.chocolat) +
    placerTexte(link, cx - link.largeur / 2 - 12, baseLink, C.chocolat) +
    queueK(cx + link.largeur / 2 - 12, baseLink, corps, C.chocolat);

  const arc = texteEnArc("CLICK & COLLECT · ARTISANS", 40, 340, cx, cy, { approche: 0.2 });
  const etoile = (a) => {
    const x = cx + 326 * Math.cos(a);
    const y = cy + 326 * Math.sin(a);
    return `<path fill="${C.framboise}" d="M${r1(x)} ${r1(y - 13)}Q${r1(x + 2.5)} ${r1(y - 2.5)} ${r1(x + 13)} ${r1(y)}Q${r1(x + 2.5)} ${r1(y + 2.5)} ${r1(x)} ${r1(y + 13)}Q${r1(x - 2.5)} ${r1(y + 2.5)} ${r1(x - 13)} ${r1(y)}Q${r1(x - 2.5)} ${r1(y - 2.5)} ${r1(x)} ${r1(y - 13)}Z"/>`;
  };

  const contenu =
    bord +
    fond +
    filet +
    `<g fill="${C.rose}">${pointilles}</g>` +
    lettres +
    `<g fill="${C.framboise}">${arc.svg}</g>` +
    etoile(arc.angleDebut + 0.13) +
    etoile(arc.angleFin - 0.13) +
    petitNoeud(cx, 218, 1.25);
  return cadrer(contenu, "Sweet Link — macaron signature", 0.015);
}

/* ---------- Favicon ---------- */
export async function favicon() {
  const cx = 256;
  const cy = 256;
  const bord = `<path fill="${C.framboise}" d="${feston(cx, cy, 252, 14, 22, { irregularite: 0.006 })}"/>`;
  const disque = `<path fill="${C.creme}" d="${cercleIrregulier(cx, cy, 192, { irregularite: 0.004 })}"/>`;
  const sl = texte("sl", 290, { espacement: -0.02 });
  const hauteur = -sl.y1;
  const lettres = placerTexte(sl, cx - sl.largeur / 2, cy + hauteur / 2 - 4, C.chocolat);
  return svg(522, 522, bord + disque + lettres, "Sweet Link", -5, -5);
}

/* ---------- C. Logo horizontal ---------- */
export async function horizontal({ encre = C.chocolat } = {}) {
  const taille = 300;
  const { t, svg: lettres } = mot("sweet link", taille, 0, 0, encre, true);
  const W = t.largeur;
  const trait = ruban(
    lisse([
      [-80, 18],
      [W * 0.12, 82],
      [W * 0.4, 112],
      [W * 0.66, 64],
      [W * 0.88, 92],
      [W + 60, 30],
    ]),
    {
      largeur: (u) => 24 * Math.max(0.35, Math.pow(Math.sin(Math.PI * u), 0.4)),
      torsions: [0.27, 0.71],
      douceur: 0.045,
      coupeDebut: true,
      coupeFin: true,
    },
  );
  return cadrer(trait + lettres, "Sweet Link");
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
  const r = 96;
  const cadre = (i) => cartouche(i, i, L - i, H - i, r + i * 0.6);
  const losange = (x, y, t) =>
    `<path fill="${C.caramel}" d="M${r1(x)} ${r1(y - t)}L${r1(x + t * 0.62)} ${r1(y)}L${r1(x)} ${r1(y + t)}L${r1(x - t * 0.62)} ${r1(y)}Z"/>`;

  const sweet = texte("sweet", 240);
  const link = texte("link", 240);
  const baseSweet = 372;
  const baseLink = baseSweet + 204;

  const contenu =
    `<path fill="${C.chocolat}" d="${cadre(0)}"/>` +
    `<path fill="${C.creme}" d="${cadre(16)}"/>` +
    `<path fill="none" stroke="${C.framboise}" stroke-width="6" d="${cadre(38)}"/>` +
    `<path fill="none" stroke="${C.framboise}" stroke-width="2.5" stroke-dasharray="2 12" stroke-linecap="round" d="${cadre(54)}"/>` +
    losange(38, H / 2, 20) +
    losange(L - 38, H / 2, 20) +
    placerTexte(sweet, L / 2 - sweet.largeur / 2, baseSweet, C.chocolat) +
    placerTexte(link, L / 2 - link.largeur / 2 - 14, baseLink, C.chocolat) +
    queueK(L / 2 + link.largeur / 2 - 14, baseLink, 240, C.chocolat) +
    petitNoeud(L / 2, 8, 1.55, 82);
  return cadrer(contenu, "Sweet Link — ticket artisan", 0.02);
}

const fichiers = {
  "sweet-link-primary": await principal(),
  "sweet-link-primary-inverse": await principal({ encre: C.creme }),
  "sweet-link-seal": await macaron(),
  "sweet-link-horizontal": await horizontal(),
  "sweet-link-horizontal-inverse": await horizontal({ encre: C.creme }),
  "sweet-link-ticket": await ticket(),
  "sweet-link-favicon": await favicon(),
};
for (const [nom, contenu] of Object.entries(fichiers)) writeFileSync(`${SORTIE}/${nom}.svg`, contenu);
