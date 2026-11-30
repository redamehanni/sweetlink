import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

// Jeton accepté uniquement par la clé secrète de TEST de Cloudflare, configurée sur Supabase local.
export const JETON_CAPTCHA_TEST = "XXXX.DUMMY.TOKEN.XXXX";

export function chargerEnvLocal() {
  const texte = readFileSync(".env.local", "utf8");
  for (const ligne of texte.split("\n")) {
    const separation = ligne.indexOf("=");
    if (separation === -1 || ligne.startsWith("#")) continue;
    const cle = ligne.slice(0, separation);
    if (!process.env[cle]) process.env[cle] = ligne.slice(separation + 1);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !service) {
    throw new Error("Les clés locales Supabase manquent dans .env.local");
  }
  if (process.env.APP_ENV !== "development" || !/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) {
    throw new Error("Ces scripts de test ne tournent que sur Supabase local.");
  }
  return { url, anon, service };
}

export function chiffreLuhn(debut: string): string {
  for (let chiffre = 0; chiffre <= 9; chiffre += 1) {
    const numero = `${debut}${chiffre}`;
    let somme = 0;
    for (let index = 0; index < numero.length; index += 1) {
      let valeur = Number(numero[numero.length - 1 - index]);
      if (index % 2 === 1) {
        valeur *= 2;
        if (valeur > 9) valeur -= 9;
      }
      somme += valeur;
    }
    if (somme % 10 === 0) return String(chiffre);
  }
  throw new Error("Luhn impossible");
}

export function exiger(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function client(url: string, cle: string) {
  return createClient(url, cle, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
