import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { C } from "./logos.mjs";

const D = fileURLToPath(new URL("../../../public/branding/logos", import.meta.url));

async function rendre(fichier, boite) {
  const source = readFileSync(`${D}/${fichier}`, "utf8");
  const [, l, h] = source.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/).map(Number);
  const echelle = Math.min(boite[0] / l, boite[1] / h);
  const largeur = Math.max(1, Math.round(l * echelle));
  const hauteur = Math.max(1, Math.round(h * echelle));
  const svg = source.replace(/width="[\d.]+" height="[\d.]+"/, `width="${largeur}" height="${hauteur}"`);
  return { input: await sharp(Buffer.from(svg)).png().toBuffer(), largeur, hauteur };
}

const libelle = (texte, x, y, { taille = 22, couleur = "#55504C", poids = 600, ancre = "start" } = {}) =>
  `<text x="${x}" y="${y}" font-family="Helvetica Neue, Helvetica, Arial" font-size="${taille}" font-weight="${poids}" fill="${couleur}" text-anchor="${ancre}">${texte}</text>`;

const fonds = [
  ["Blanc", "#FFFFFF"],
  ["Ivoire", C.creme],
  ["Lin", "#EDE6DC"],
  ["Chocolat", C.chocolat],
];
const logos = [
  ["A · Principal", "sweet-link-primary.svg", "sweet-link-primary-inverse.svg"],
  ["B · Macaron", "sweet-link-seal.svg", "sweet-link-seal.svg"],
  ["C · Horizontal", "sweet-link-horizontal.svg", "sweet-link-horizontal-inverse.svg"],
  ["D · Ticket", "sweet-link-ticket.svg", "sweet-link-ticket.svg"],
];

const MARGE = 80;
const COL = 470;
const LIGNE = 400;
const ENTETE = 150;
const W = MARGE * 2 + 190 + COL * 4;
const yPetits = ENTETE + LIGNE * logos.length + 60;
const H = yPetits + 500;

const calques = [];
let dessin = libelle("Sweet Link — planche de validation des logos", MARGE, 78, { taille: 38, couleur: C.chocolat, poids: 700 });
dessin += libelle("SVG vectorisés · PNG 2048 px transparents · Instrument Serif et Instrument Sans · palette Maison : ivoire, encre chocolat, bordeaux", MARGE, 116, { taille: 20, poids: 400 });

fonds.forEach(([nom], j) => {
  dessin += libelle(nom, MARGE + 190 + COL * j + (COL - 30) / 2, ENTETE - 12, { ancre: "middle", taille: 20 });
});

for (const [i, [nom, normal, inverse]] of logos.entries()) {
  const y = ENTETE + LIGNE * i;
  dessin += libelle(nom, MARGE, y + LIGNE / 2, { taille: 22, couleur: C.chocolat, poids: 700 });
  for (const [j, [, couleur]] of fonds.entries()) {
    const x = MARGE + 190 + COL * j;
    dessin += `<rect x="${x}" y="${y}" width="${COL - 30}" height="${LIGNE - 30}" rx="18" fill="${couleur}" stroke="#D8D4CF"/>`;
    const fichier = couleur === C.chocolat ? inverse : normal;
    const r = await rendre(fichier, [COL - 110, LIGNE - 110]);
    calques.push({ input: r.input, left: Math.round(x + (COL - 30 - r.largeur) / 2), top: Math.round(y + (LIGNE - 30 - r.hauteur) / 2) });
  }
}

dessin += libelle("Lisibilité en petit — taille réelle", MARGE, yPetits, { taille: 22, couleur: C.chocolat, poids: 700 });
const tailles = [160, 128, 96, 64, 48, 32];
let x = MARGE;
for (const t of tailles) {
  for (const [k, couleur] of [C.creme, "#FFFFFF"].entries()) {
    const y = yPetits + 30 + k * 210;
    dessin += `<rect x="${x}" y="${y}" width="${t + 30}" height="${Math.max(t + 30, 60)}" rx="10" fill="${couleur}" stroke="#D8D4CF"/>`;
    const r = await rendre("sweet-link-seal.svg", [t, t]);
    calques.push({ input: r.input, left: x + 15 + Math.round((t - r.largeur) / 2), top: y + 15 + Math.round((t - r.hauteur) / 2) });
  }
  dessin += libelle(`${t} px`, x + (t + 30) / 2, yPetits + 30 + 420 + 6, { ancre: "middle", taille: 16, poids: 400 });
  x += t + 60;
}

x += 40;
dessin += libelle("Favicon", x, yPetits + 2, { taille: 18, couleur: C.chocolat, poids: 700 });
for (const t of [64, 32, 16]) {
  for (const [k, couleur] of ["#FFFFFF", C.chocolat].entries()) {
    const y = yPetits + 30 + k * 110;
    dessin += `<rect x="${x}" y="${y}" width="${t + 24}" height="${t + 24}" rx="8" fill="${couleur}" stroke="#D8D4CF"/>`;
    const r = await rendre("sweet-link-favicon.svg", [t, t]);
    calques.push({ input: r.input, left: x + 12 + Math.round((t - r.largeur) / 2), top: y + 12 + Math.round((t - r.hauteur) / 2) });
  }
  dessin += libelle(`${t} px`, x + (t + 24) / 2, yPetits + 30 + 230, { ancre: "middle", taille: 16, poids: 400 });
  x += t + 50;
}

const fond = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#ECEAE7"/>${dessin}</svg>`;
await sharp(Buffer.from(fond)).composite(calques).png().toFile(process.argv[2] ?? fileURLToPath(new URL("../planche-validation-logos.png", import.meta.url)));
console.log(W, H);
