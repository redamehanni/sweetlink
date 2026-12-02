import opentype from "opentype.js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

/** Palette Maison. Les noms d'origine restent ceux du ruban (face, envers, reflet). */
export const C = {
  creme: "#F6F1EA",
  framboise: "#6E2433",
  framboiseOmbre: "#4F1823",
  framboiseLumiere: "#F6F1EA",
  chocolat: "#2A1C16",
  rose: "#DDD2C4",
  caramel: "#6E2433",
  encreDouce: "#6B5A4F",
};

const police = (f) => opentype.parse(readFileSync(new URL(`./polices/${f}`, import.meta.url)).buffer);
export const serif = police("instrumentserif-400.ttf");
export const serifItalique = police("instrumentserif-400-italic.ttf");
export const sans = police("instrumentsans-600.ttf");

const r1 = (n) => Math.round(n * 10) / 10;

/* ---------- Texte vectorisé ---------- */

/** `toPathData` d’opentype.js écrit parfois « NaN » : on sérialise les commandes nous-mêmes. */
function versD(commandes, dx = 0, dy = 0) {
  const f = (v) => {
    const n = r1(v);
    if (!Number.isFinite(n)) throw new Error("Coordonnée invalide dans un glyphe");
    return Object.is(n, -0) ? 0 : n;
  };
  return commandes
    .map((c) => {
      if (c.type === "M" || c.type === "L") return `${c.type}${f(c.x + dx)} ${f(c.y + dy)}`;
      if (c.type === "Q") return `Q${f(c.x1 + dx)} ${f(c.y1 + dy)} ${f(c.x + dx)} ${f(c.y + dy)}`;
      if (c.type === "C") return `C${f(c.x1 + dx)} ${f(c.y1 + dy)} ${f(c.x2 + dx)} ${f(c.y2 + dy)} ${f(c.x + dx)} ${f(c.y + dy)}`;
      return "Z";
    })
    .join("");
}

export function texte(chaine, taille, { police = serif, espacement = -0.01 } = {}) {
  const echelle = taille / police.unitsPerEm;
  const glyphes = [...chaine].map((c) => police.charToGlyph(c));
  let x = 0;
  let d = "";
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  glyphes.forEach((g, i) => {
    const chemin = g.getPath(x, 0, taille);
    if (chemin.commands.length > 0) {
      d += versD(chemin.commands);
      const b = chemin.getBoundingBox();
      x1 = Math.min(x1, b.x1);
      y1 = Math.min(y1, b.y1);
      x2 = Math.max(x2, b.x2);
      y2 = Math.max(y2, b.y2);
    }
    const suivant = glyphes[i + 1];
    x += g.advanceWidth * echelle + taille * espacement;
    if (suivant) x += police.getKerningValue(g, suivant) * echelle;
  });
  return { d, x1, y1, x2, y2, largeur: x2 - x1 };
}

/** Texte posé sur un arc (bas du cercle), lettres debout, lisible de gauche à droite. */
export function texteEnArc(chaine, taille, rayon, cx, cy, { police = sans, approche = 0.16 } = {}) {
  const echelle = taille / police.unitsPerEm;
  const glyphes = [...chaine].map((c) => police.charToGlyph(c));
  const avances = glyphes.map((g) => g.advanceWidth * echelle + taille * approche);
  const longueur = avances.reduce((a, b) => a + b, 0) - taille * approche;
  let angle = Math.PI / 2 + longueur / 2 / rayon;
  let sortie = "";
  glyphes.forEach((g, i) => {
    const demi = (g.advanceWidth * echelle) / 2;
    const a = angle - demi / rayon;
    const x = cx + rayon * Math.cos(a);
    const y = cy + rayon * Math.sin(a);
    const phi = ((a - Math.PI / 2) * 180) / Math.PI;
    const d = versD(g.getPath(-demi, 0, taille).commands);
    if (d) sortie += `<path transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(phi)})" d="${d}"/>`;
    angle -= avances[i] / rayon;
  });
  return { svg: sortie, angleDebut: Math.PI / 2 + longueur / 2 / rayon, angleFin: Math.PI / 2 - longueur / 2 / rayon };
}

/* ---------- Géométrie ---------- */

function cubique(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

/** Courbe faite de cubiques enchaînées : [p0, c1, c2, p1, c3, c4, p2, …]. */
function echantillonner(points, pas = 60) {
  const sortie = [];
  for (let i = 0; i + 3 < points.length; i += 3) {
    for (let k = 0; k < pas; k += 1) sortie.push(cubique(points[i], points[i + 1], points[i + 2], points[i + 3], k / pas));
  }
  sortie.push(points[points.length - 1]);
  return sortie;
}

/** Points de passage → cubiques enchaînées sans cassure (Catmull-Rom). */
export function lisse(passages, tension = 1) {
  const p = [passages[0], ...passages, passages[passages.length - 1]];
  const sortie = [passages[0]];
  for (let i = 1; i < p.length - 2; i += 1) {
    const [a, b, c, d] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    sortie.push(
      [b[0] + ((c[0] - a[0]) / 6) * tension, b[1] + ((c[1] - a[1]) / 6) * tension],
      [c[0] - ((d[0] - b[0]) / 6) * tension, c[1] - ((d[1] - b[1]) / 6) * tension],
      c,
    );
  }
  return sortie;
}

function polygone(points) {
  return `M${points.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L")}Z`;
}

/**
 * Bande de satin le long d’une courbe.
 * largeur(u) : largeur à l’abscisse u ∈ [0, 1].
 * torsions : abscisses où le ruban se retourne (largeur nulle, face inversée).
 * revers(u) : vrai quand on voit le dos du ruban (hors torsions).
 */
export function ruban(points, {
  largeur,
  torsions = [],
  douceur = 0.035,
  revers = () => false,
  coupeDebut = false,
  coupeFin = false,
  reflet = false,
}) {
  const p = echantillonner(points);
  const n = p.length;
  const longueurs = [0];
  for (let i = 1; i < n; i += 1) longueurs.push(longueurs[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const total = longueurs[n - 1];

  const facteur = (u) => torsions.reduce((f, t) => f * Math.tanh((u - t) / douceur), 1);
  const morceaux = [];
  let courant = null;

  for (let i = 0; i < n; i += 1) {
    const u = longueurs[i] / total;
    const a = p[Math.max(0, i - 1)];
    const b = p[Math.min(n - 1, i + 1)];
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    const nx = -ty / l;
    const ny = tx / l;
    const f = facteur(u);
    const w = (largeur(u) * (0.14 + 0.86 * Math.abs(f))) / 2;
    const dos = (f < 0) !== revers(u);
    if (!courant || courant.dos !== dos) {
      if (courant) {
        courant.g.push(p[i]);
        courant.d.push(p[i]);
      }
      courant = { dos, g: [], d: [], c: [] };
      morceaux.push(courant);
    }
    courant.g.push([p[i][0] + nx * w, p[i][1] + ny * w]);
    courant.d.push([p[i][0] - nx * w, p[i][1] - ny * w]);
    courant.c.push({ x: p[i][0], y: p[i][1], nx, ny, w });
  }

  const tangente = (i, j) => {
    const l = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]) || 1;
    return [(p[j][0] - p[i][0]) / l, (p[j][1] - p[i][1]) / l];
  };

  let svg = "";
  morceaux.forEach((m, k) => {
    const contour = [...m.g];
    if (coupeFin && k === morceaux.length - 1) {
      const [tx, ty] = tangente(n - 6, n - 1);
      const w = largeur(1);
      contour.push([p[n - 1][0] - tx * w * 0.75, p[n - 1][1] - ty * w * 0.75]);
    }
    contour.push(...[...m.d].reverse());
    if (coupeDebut && k === 0) {
      const [tx, ty] = tangente(0, 5);
      const w = largeur(0);
      contour.push([p[0][0] + tx * w * 0.75, p[0][1] + ty * w * 0.75]);
    }
    svg += `<path fill="${m.dos ? C.framboiseOmbre : C.framboise}" d="${polygone(contour)}"/>`;
    if (reflet && !m.dos && m.c.length > 24) {
      const debut = Math.round(m.c.length * 0.08);
      const fin = Math.round(m.c.length * 0.86);
      const partie = m.c.slice(debut, fin);
      const effile = (i) => Math.sin((Math.PI * i) / (partie.length - 1));
      const g = partie.map((c, i) => [c.x + c.nx * c.w * (0.16 + 0.22 * effile(i)), c.y + c.ny * c.w * (0.16 + 0.22 * effile(i))]);
      const d = partie.map((c) => [c.x + c.nx * c.w * 0.16, c.y + c.ny * c.w * 0.16]);
      svg += `<path fill="${C.framboiseLumiere}" fill-opacity="0.4" d="${polygone([...g, ...d.reverse()])}"/>`;
    }
  });
  return svg;
}

/** Nœud : deux boucles et le cœur du nœud, centré sur (0, 0). */
export function noeud({ envergure = 120, hauteur = 62, epaisseur = 20 } = {}) {
  const boucle = (s) => {
    const pts = [
      [0, 0],
      [s * envergure * 0.12, -hauteur * 0.95],
      [s * envergure * 0.72, -hauteur * 1.3],
      [s * envergure * 0.97, -hauteur * 0.78],
      [s * envergure * 1.14, -hauteur * 0.32],
      [s * envergure * 0.62, hauteur * 0.12],
      [s * epaisseur * 0.3, epaisseur * 0.2],
    ];
    const largeur = (u) => epaisseur * (0.5 + 0.62 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))));
    const pli = (u) => (u < 0.6 ? 0 : largeur(u) * 0.62 * Math.min(1, (u - 0.6) / 0.25));
    return (
      ruban(pts, { largeur }) +
      ruban(pts, { largeur: pli, reflet: false }).replaceAll(C.framboise, C.framboiseOmbre)
    );
  };
  const cote = epaisseur * 1.15;
  const coeur =
    `<rect x="${r1(-cote / 2)}" y="${r1(-cote * 0.62)}" width="${r1(cote)}" height="${r1(cote * 1.2)}" rx="${r1(cote * 0.38)}" fill="${C.framboise}"/>` +
    `<path fill="${C.framboiseOmbre}" d="M${r1(-cote * 0.18)} ${r1(-cote * 0.5)}Q${r1(-cote * 0.32)} 0 ${r1(-cote * 0.16)} ${r1(cote * 0.5)}L${r1(-cote * 0.05)} ${r1(cote * 0.5)}Q${r1(-cote * 0.2)} 0 ${r1(-cote * 0.06)} ${r1(-cote * 0.5)}Z"/>` +
    `<path fill="${C.framboiseLumiere}" fill-opacity="0.6" d="M${r1(cote * 0.12)} ${r1(-cote * 0.44)}Q${r1(cote * 0.26)} 0 ${r1(cote * 0.14)} ${r1(cote * 0.44)}L${r1(cote * 0.22)} ${r1(cote * 0.42)}Q${r1(cote * 0.34)} 0 ${r1(cote * 0.2)} ${r1(-cote * 0.42)}Z"/>`;
  return { boucles: boucle(-1) + boucle(1), coeur };
}

/* ---------- Bord festonné ---------- */

function bruit(seed) {
  return (a) =>
    Math.sin(a * 3 + seed) * 0.5 + Math.sin(a * 7 + seed * 2.1) * 0.3 + Math.sin(a * 13 + seed * 0.7) * 0.2;
}

/** Contour festonné, légèrement irrégulier comme un tampon encré. */
export function feston(cx, cy, rayon, nombre, profondeur, { irregularite = 0.012, seed = 1.3 } = {}) {
  const n = nombre * 40;
  const b = bruit(seed);
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const phase = ((i % 40) / 40) * Math.PI;
    const bosse = Math.pow(Math.sin(phase), 0.55);
    const r = rayon - profondeur + profondeur * bosse + rayon * irregularite * b(a);
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return polygone(pts);
}

export function cercleIrregulier(cx, cy, rayon, { irregularite = 0.006, seed = 4.2 } = {}) {
  const b = bruit(seed);
  const pts = [];
  for (let i = 0; i < 360; i += 1) {
    const a = (i / 360) * Math.PI * 2;
    const r = rayon * (1 + irregularite * b(a));
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return polygone(pts);
}

export function anneau(cx, cy, rayon, epaisseur, options) {
  return `${cercleIrregulier(cx, cy, rayon + epaisseur / 2, options)}${inverser(cercleIrregulier(cx, cy, rayon - epaisseur / 2, { ...options, seed: (options?.seed ?? 4.2) + 0.3 }))}`;
}

function inverser(d) {
  const pts = d.slice(1, -1).split("L").map((c) => c.split(" ").map(Number));
  return polygone(pts.reverse());
}

export function svg(largeur, hauteur, contenu, titre, x = 0, y = 0) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r1(x)} ${r1(y)} ${r1(largeur)} ${r1(hauteur)}" width="${r1(largeur)}" height="${r1(hauteur)}" role="img" aria-label="${titre}"><title>${titre}</title>${contenu}</svg>\n`;
}

/** Cadre le viewBox sur le contenu réellement dessiné, avec une marge. */
export async function cadrer(contenu, titre, marge = 0.04) {
  const sharp = (await import("sharp")).default;
  const etendue = 4000;
  const brouillon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1000 -1000 ${etendue} ${etendue}" width="${etendue / 2}" height="${etendue / 2}">${contenu}</svg>`;
  const { info } = await sharp(Buffer.from(brouillon)).png().trim({ threshold: 0 }).toBuffer({ resolveWithObject: true });
  const echelle = 2;
  const x = -1000 + Math.abs(info.trimOffsetLeft) * echelle;
  const y = -1000 + Math.abs(info.trimOffsetTop) * echelle;
  const l = info.width * echelle;
  const h = info.height * echelle;
  const m = Math.max(l, h) * marge;
  return svg(l + 2 * m, h + 2 * m, contenu, titre, x - m, y - m);
}

export { echantillonner, polygone, r1, mkdirSync, writeFileSync };
