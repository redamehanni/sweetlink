import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { readFileSync, readdirSync } from "node:fs";

const D = fileURLToPath(new URL("../../../public/branding/logos", import.meta.url));

export async function rendre(fichier, cote) {
  const source = readFileSync(`${D}/${fichier}`, "utf8");
  const [, l, h] = source.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/).map(Number);
  const echelle = cote / Math.max(l, h);
  const largeur = Math.round(l * echelle);
  const hauteur = Math.round(h * echelle);
  const svg = source.replace(/width="[\d.]+" height="[\d.]+"/, `width="${largeur}" height="${hauteur}"`);
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}

const rapport = [];
for (const fichier of readdirSync(D).filter((f) => f.endsWith(".svg"))) {
  const cote = fichier.includes("favicon") ? 512 : 2048;
  const png = await rendre(fichier, cote);
  const sortie = `${D}/${fichier.replace(".svg", ".png")}`;
  await sharp(png).toFile(sortie);

  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => data[(y * info.width + x) * 4 + 3];
  const coins = [px(0, 0), px(info.width - 1, 0), px(0, info.height - 1), px(info.width - 1, info.height - 1)];
  let transparents = 0;
  let bords = 0;
  let halos = 0;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) transparents += 1;
    else if (a < 255) {
      bords += 1;
      if (data[i] > 248 && data[i + 1] > 248 && data[i + 2] > 248) halos += 1;
    }
  }
  const total = info.width * info.height;
  rapport.push({
    fichier: fichier.replace(".svg", ".png"),
    taille: `${info.width}×${info.height}`,
    alpha: info.channels === 4,
    coinsTransparents: coins.every((a) => a === 0),
    fondTransparent: `${Math.round((transparents / total) * 100)} %`,
    pixelsDeBord: bords,
    halosBlancs: halos,
  });
}
console.table(rapport);
