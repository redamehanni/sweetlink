/**
 * Textures Scrap Cooking : papiers raccordables et taches d'aquarelle.
 * Rendu SVG (feTurbulence) → WebP, une seule fois : `npm run textures`.
 * Les papiers utilisent stitchTiles pour se répéter sans couture.
 */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const SORTIE = join(import.meta.dirname, "..", "public", "textures");

type Papier = {
  nom: string;
  taille: number;
  fond: string;
  /** Marbrure de vieillissement : fréquence, couleur RVB 0-1, opacité max. */
  marbrure: { frequence: number; rvb: [number, number, number]; opacite: number; graine: number };
  fibres: { opacite: number };
  grain: { opacite: number };
  points?: { opacite: number };
};

function svgPapier({ taille, fond, marbrure, fibres, grain, points }: Papier) {
  const [r, v, b] = marbrure.rvb;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${taille}" height="${taille}">
  <filter id="m" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="${marbrure.frequence}" numOctaves="4" seed="${marbrure.graine}" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 ${r} 0 0 0 0 ${v} 0 0 0 0 ${b} 0 0 0 ${marbrure.opacite * 3.2} -${marbrure.opacite * 1.1}"/>
  </filter>
  <filter id="f" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.035 0.16" numOctaves="3" seed="7" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 0.36 0 0 0 0 0.25 0 0 0 0 0.16 0 0 0 ${fibres.opacite * 4} -${fibres.opacite * 1.6}"/>
  </filter>
  <filter id="g" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 0.35 0 0 0 0 0.24 0 0 0 0 0.17 0 0 0 ${grain.opacite} 0"/>
  </filter>
  ${
    points
      ? `<filter id="p" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="1" seed="11" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 0.3 0 0 0 0 0.2 0 0 0 0 0.13 0 0 0 9 -6.6"/>
    <feComponentTransfer><feFuncA type="linear" slope="${points.opacite}"/></feComponentTransfer>
  </filter>`
      : ""
  }
  <rect width="100%" height="100%" fill="${fond}"/>
  <rect width="100%" height="100%" filter="url(#m)"/>
  <rect width="100%" height="100%" filter="url(#f)"/>
  <rect width="100%" height="100%" filter="url(#g)"/>
  ${points ? `<rect width="100%" height="100%" filter="url(#p)"/>` : ""}
</svg>`;
}

const PAPIERS: Papier[] = [
  {
    nom: "papier-carnet",
    taille: 640,
    fond: "#F8EFE3",
    marbrure: { frequence: 0.0045, rvb: [0.78, 0.6, 0.42], opacite: 0.16, graine: 21 },
    fibres: { opacite: 0.05 },
    grain: { opacite: 0.07 },
  },
  {
    nom: "papier-ivoire",
    taille: 480,
    fond: "#FFF9F1",
    marbrure: { frequence: 0.006, rvb: [0.85, 0.7, 0.52], opacite: 0.09, graine: 5 },
    fibres: { opacite: 0.035 },
    grain: { opacite: 0.05 },
  },
  {
    nom: "kraft",
    taille: 480,
    fond: "#DCBE9F",
    marbrure: { frequence: 0.008, rvb: [0.6, 0.42, 0.27], opacite: 0.18, graine: 9 },
    fibres: { opacite: 0.12 },
    grain: { opacite: 0.1 },
  },
  {
    nom: "ticket",
    taille: 480,
    fond: "#F3E6D0",
    marbrure: { frequence: 0.007, rvb: [0.72, 0.53, 0.33], opacite: 0.2, graine: 33 },
    fibres: { opacite: 0.06 },
    grain: { opacite: 0.08 },
    points: { opacite: 0.35 },
  },
];

type Tache = { nom: string; couleur: string; graine: number; forme: string };

/** Pigment dilué, bord plus sombre où l'eau a séché, granulation. */
function svgTache({ couleur, graine, forme }: Tache) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="560" viewBox="0 0 560 560">
  <filter id="a" x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="4" seed="${graine}" result="bruit"/>
    <feDisplacementMap in="SourceGraphic" in2="bruit" scale="120" xChannelSelector="R" yChannelSelector="G" result="forme"/>
    <feGaussianBlur in="forme" stdDeviation="5" result="doux"/>
    <feMorphology in="doux" operator="erode" radius="7" result="coeur"/>
    <feGaussianBlur in="coeur" stdDeviation="9" result="coeurDoux"/>
    <feComposite in="doux" in2="coeurDoux" operator="out" result="bord"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="${graine + 4}" result="grain"/>
    <feColorMatrix in="grain" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1.3 0 0 0 -0.2" result="grainA"/>
    <feComposite in="doux" in2="grainA" operator="in" result="pigment"/>
    <feComponentTransfer in="pigment" result="lavis"><feFuncA type="linear" slope="0.55"/></feComponentTransfer>
    <feComponentTransfer in="bord" result="liseré"><feFuncA type="linear" slope="0.5"/></feComponentTransfer>
    <feMerge><feMergeNode in="lavis"/><feMergeNode in="liseré"/></feMerge>
  </filter>
  <g filter="url(#a)" fill="${couleur}">${forme}</g>
</svg>`;
}

const TACHES: Tache[] = [
  { nom: "aquarelle-rose", couleur: "#E6A8B4", graine: 4, forme: `<ellipse cx="280" cy="280" rx="190" ry="150"/>` },
  { nom: "aquarelle-vanille", couleur: "#E9C98E", graine: 12, forme: `<ellipse cx="280" cy="280" rx="200" ry="135" transform="rotate(-18 280 280)"/>` },
  { nom: "aquarelle-sauge", couleur: "#AFC6AA", graine: 27, forme: `<circle cx="280" cy="280" r="165"/>` },
  {
    nom: "aquarelle-cafe",
    couleur: "#C9A07C",
    graine: 41,
    forme: `<circle cx="280" cy="280" r="150" fill="none" stroke="#C9A07C" stroke-width="26"/><circle cx="410" cy="190" r="22"/>`,
  },
];

await mkdir(SORTIE, { recursive: true });

for (const papier of PAPIERS) {
  const fichier = join(SORTIE, `${papier.nom}.webp`);
  const info = await sharp(Buffer.from(svgPapier(papier))).webp({ quality: 80 }).toFile(fichier);
  console.log(`${papier.nom}.webp ${(info.size / 1024).toFixed(1)} Ko`);
}

for (const tache of TACHES) {
  const fichier = join(SORTIE, `${tache.nom}.webp`);
  const info = await sharp(Buffer.from(svgTache(tache)))
    .resize(420)
    .webp({ quality: 78, alphaQuality: 70 })
    .toFile(fichier);
  console.log(`${tache.nom}.webp ${(info.size / 1024).toFixed(1)} Ko`);
}
