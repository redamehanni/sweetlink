import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

// Chaque usage a son propre contexte : un HMAC d'email ne peut pas être rejoué comme HMAC de mobile.
export type ContexteHmac =
  | "email"
  | "phone"
  | "device"
  | "ip_prefix"
  | "address"
  | "otp"
  | "rate_limit"
  | "cookie_appareil";

export function hmac(secret: string, contexte: ContexteHmac, valeur: string): string {
  return createHmac("sha256", secret).update(`${contexte}:${valeur}`).digest("hex");
}

export function egalesEnTempsConstant(a: string, b: string): boolean {
  const tamponA = Buffer.from(a, "utf8");
  const tamponB = Buffer.from(b, "utf8");
  if (tamponA.length !== tamponB.length) {
    timingSafeEqual(tamponA, tamponA);
    return false;
  }
  return timingSafeEqual(tamponA, tamponB);
}

function cleDeChiffrement(secret: string): Buffer {
  return Buffer.from(hkdfSync("sha256", secret, "sweet-link", "chiffrement-mobile-v1", 32));
}

export function chiffrer(secret: string, texte: string): string {
  const iv = randomBytes(12);
  const chiffreur = createCipheriv("aes-256-gcm", cleDeChiffrement(secret), iv);
  const contenu = Buffer.concat([chiffreur.update(texte, "utf8"), chiffreur.final()]);
  const etiquette = chiffreur.getAuthTag();
  return `v1.${Buffer.concat([iv, etiquette, contenu]).toString("base64url")}`;
}

export function dechiffrer(secret: string, valeur: string): string {
  if (!valeur.startsWith("v1.")) throw new Error("Format chiffré inconnu.");
  const brut = Buffer.from(valeur.slice(3), "base64url");
  const dechiffreur = createDecipheriv("aes-256-gcm", cleDeChiffrement(secret), brut.subarray(0, 12));
  dechiffreur.setAuthTag(brut.subarray(12, 28));
  return Buffer.concat([dechiffreur.update(brut.subarray(28)), dechiffreur.final()]).toString("utf8");
}

export function genererCodeOtp(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function empreinteOtp(secret: string, utilisateur: string, e164: string, code: string): string {
  return hmac(secret, "otp", `${utilisateur}:${e164}:${code}`);
}

// IP tronquée avant hachage : /24 en IPv4, /48 en IPv6.
export function prefixeIp(ip: string): string | null {
  const brute = ip.trim().replace(/^::ffff:/, "");
  const ipv4 = brute.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const octets = ipv4.slice(1, 4).map(Number);
    if (octets.some((octet) => octet > 255)) return null;
    return `${octets.join(".")}.0/24`;
  }
  if (!brute.includes(":") || !/^[0-9a-f:]+$/i.test(brute)) return null;

  const [gauche, droite = ""] = brute.toLowerCase().split("::");
  const groupesGauche = gauche ? gauche.split(":") : [];
  const groupesDroite = droite ? droite.split(":") : [];
  const manquants = 8 - groupesGauche.length - groupesDroite.length;
  if (manquants < 0 || (!brute.includes("::") && manquants !== 0)) return null;
  const groupes = [...groupesGauche, ...Array(manquants).fill("0"), ...groupesDroite];
  return `${groupes.slice(0, 3).map((groupe) => groupe.padStart(4, "0")).join(":")}::/48`;
}

export function signerJeton(secret: string, valeur: string): string {
  return `${valeur}.${hmac(secret, "cookie_appareil", valeur).slice(0, 32)}`;
}

export function lireJetonSigne(secret: string, jeton: string | undefined): string | null {
  if (!jeton) return null;
  const point = jeton.lastIndexOf(".");
  if (point < 1) return null;
  const valeur = jeton.slice(0, point);
  return egalesEnTempsConstant(signerJeton(secret, valeur), jeton) ? valeur : null;
}
