const HEX = /^#([0-9a-f]{6})$/i;

export function estHex(valeur: string) {
  return HEX.test(valeur);
}

function canal(octet: number) {
  const c = octet / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string) {
  const correspondance = HEX.exec(hex);
  if (!correspondance?.[1]) throw new Error(`Couleur invalide : ${hex}`);
  const valeur = Number.parseInt(correspondance[1], 16);
  const r = canal((valeur >> 16) & 255);
  const g = canal((valeur >> 8) & 255);
  const b = canal(valeur & 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(premier: string, second: string) {
  const a = luminance(premier);
  const b = luminance(second);
  const [clair, fonce] = a > b ? [a, b] : [b, a];
  return (clair + 0.05) / (fonce + 0.05);
}

export const SEUIL_TEXTE = 4.5;

/** Équivalent de color-mix(in srgb, couleur part%, fond). */
export function melanger(couleur: string, fond: string, part: number) {
  const lire = (hex: string) => {
    const valeur = Number.parseInt(hex.slice(1), 16);
    return [(valeur >> 16) & 255, (valeur >> 8) & 255, valeur & 255];
  };
  const a = lire(couleur);
  const b = lire(fond);
  const canaux = a.map((canal, i) => Math.round(canal * part + (b[i] ?? 0) * (1 - part)));
  return `#${canaux.map((canal) => canal.toString(16).padStart(2, "0")).join("")}`;
}
