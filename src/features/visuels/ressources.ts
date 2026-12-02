import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const DOSSIER_POLICES = path.join(process.cwd(), "src/features/visuels/polices");
const PUBLIC = path.join(process.cwd(), "public");

async function police(fichier: string) {
  return readFile(path.join(DOSSIER_POLICES, fichier));
}

const [serif, serifItalique, sans, sansDemiGras] = await Promise.all([
  police("InstrumentSerif-Regular.ttf"),
  police("InstrumentSerif-Italic.ttf"),
  police("InstrumentSans-Medium.ttf"),
  police("InstrumentSans-SemiBold.ttf"),
]);

export const POLICES_VISUEL = [
  { name: "Serif", data: serif, weight: 400, style: "normal" },
  { name: "Serif", data: serifItalique, weight: 400, style: "italic" },
  { name: "Sans", data: sans, weight: 500, style: "normal" },
  { name: "Sans", data: sansDemiGras, weight: 600, style: "normal" },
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
