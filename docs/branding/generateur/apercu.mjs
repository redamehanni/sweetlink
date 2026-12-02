import sharp from "sharp";
import { readFileSync } from "node:fs";

const [fichier, sortie, fond = "#FFF3E5", largeur = "1400"] = process.argv.slice(2);
const source = readFileSync(fichier, "utf8");
const vb = source.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/);
const l = Number(largeur);
const h = Math.round((l * Number(vb[2])) / Number(vb[1]));
const image = await sharp(Buffer.from(source.replace(/width="[\d.]+" height="[\d.]+"/, `width="${l}" height="${h}"`)))
  .png()
  .toBuffer();
await sharp({ create: { width: l, height: h, channels: 4, background: fond } })
  .composite([{ input: image }])
  .png()
  .toFile(sortie);
