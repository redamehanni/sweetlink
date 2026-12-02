import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { HAUTEUR_VISUEL, LARGEUR_VISUEL } from "./modele";

const DOSSIER_POLICES = path.join(process.cwd(), "src/features/visuels/polices");
const PUBLIC = path.join(process.cwd(), "public");

async function police(fichier: string) {
  return readFile(path.join(DOSSIER_POLICES, fichier));
}

const [playfair, playfairItalique, nunito, nunitoNoir, caveat] = await Promise.all([
  police("PlayfairDisplay-Bold.ttf"),
  police("PlayfairDisplay-BoldItalic.ttf"),
  police("NunitoSans-Bold.ttf"),
  police("NunitoSans-Black.ttf"),
  police("Caveat-Bold.ttf"),
]);

export const POLICES_VISUEL = [
  { name: "Playfair", data: playfair, weight: 700, style: "normal" },
  { name: "Playfair", data: playfairItalique, weight: 700, style: "italic" },
  { name: "Nunito", data: nunito, weight: 700, style: "normal" },
  { name: "Nunito", data: nunitoNoir, weight: 900, style: "normal" },
  { name: "Caveat", data: caveat, weight: 700, style: "normal" },
] as const;

const images = new Map<string, Promise<string>>();

function memoriser(cle: string, produire: () => Promise<string>): Promise<string> {
  let image = images.get(cle);
  if (!image) {
    image = produire().catch((erreur: unknown) => {
      images.delete(cle);
      throw erreur;
    });
    images.set(cle, image);
  }
  return image;
}

function fichierPublic(src: string): string {
  const fichier = path.normalize(path.join(PUBLIC, src));
  if (!fichier.startsWith(PUBLIC + path.sep)) throw new Error("Chemin d’image invalide");
  return fichier;
}

/** Satori ne lit pas le WebP : les stickers passent en PNG transparent. */
export function stickerPng(src: string): Promise<string> {
  return memoriser(`sticker:${src}`, async () => {
    const png = await sharp(fichierPublic(src))
      .resize(512, 512, { fit: "inside", withoutEnlargement: true })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  });
}

/** Papier ivoire répété sur toute la story. */
export function fondPapier(): Promise<string> {
  return memoriser("fond", async () => {
    const tuile = await readFile(fichierPublic("/textures/papier-ivoire.webp"));
    const jpeg = await sharp({
      create: { width: LARGEUR_VISUEL, height: HAUTEUR_VISUEL, channels: 3, background: "#f8efe3" },
    })
      .composite([{ input: tuile, tile: true }])
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  });
}
