import "server-only";
import { AppError } from "@/lib/errors";
import { lireEnvironnementServeur } from "@/lib/env/server";

export const CHAMP_TURNSTILE = "cf-turnstile-response";

export function lireJetonTurnstile(formulaire: FormData): string {
  const jeton = formulaire.get(CHAMP_TURNSTILE);
  return typeof jeton === "string" ? jeton : "";
}

// Vérification côté serveur. Sans clé secrète, rien n'est accepté.
export async function verifierTurnstile(jeton: string, ip: string | null): Promise<boolean> {
  const secret = lireEnvironnementServeur().TURNSTILE_SECRET_KEY;
  if (!secret) {
    throw new AppError("configuration", "La protection anti-robot n'est pas configurée.", 503);
  }
  if (!jeton || jeton.length > 2048) return false;

  const corps = new URLSearchParams({ secret, response: jeton });
  if (ip) corps.set("remoteip", ip);

  try {
    const reponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: corps,
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    const resultat = (await reponse.json()) as { success?: boolean };
    return resultat.success === true;
  } catch {
    return false;
  }
}
