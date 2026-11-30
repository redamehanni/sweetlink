import "server-only";
import { cookies, headers } from "next/headers";
import { AppError } from "@/lib/errors";
import { lireEnvironnementServeur } from "@/lib/env/server";
import { creerClientAdmin } from "@/lib/supabase/admin";
import { hmac, lireJetonSigne, prefixeIp } from "./crypto";

export const COOKIE_APPAREIL = "sl_appareil";

export function lireSecretAntifraude(): string {
  const secret = lireEnvironnementServeur().FRAUD_HMAC_SECRET;
  if (!secret) {
    throw new AppError(
      "configuration",
      "L'inscription est momentanément indisponible. Réessayez plus tard.",
      503,
    );
  }
  return secret;
}

export type ContexteRequete = {
  ip: string | null;
  ipHmac: string | null;
  appareilHmac: string | null;
};

export async function lireContexteRequete(): Promise<ContexteRequete> {
  const secret = lireSecretAntifraude();
  const entetes = await headers();
  const ip =
    entetes.get("x-forwarded-for")?.split(",")[0]?.trim() || entetes.get("x-real-ip")?.trim() || null;
  const prefixe = ip ? prefixeIp(ip) : null;
  const appareil = lireJetonSigne(secret, (await cookies()).get(COOKIE_APPAREIL)?.value);

  return {
    ip,
    ipHmac: prefixe ? hmac(secret, "ip_prefix", prefixe) : null,
    appareilHmac: appareil ? hmac(secret, "device", appareil) : null,
  };
}

// Les clés de limitation sont des HMAC : aucune donnée personnelle en clair dans rate_limits.
export async function sousLaLimite(portee: string, valeur: string, maximum: number, fenetre: string): Promise<boolean> {
  const cle = `${portee}:${hmac(lireSecretAntifraude(), "rate_limit", `${portee}:${valeur}`)}`;
  const { data, error } = await creerClientAdmin().rpc("check_rate_limit", {
    p_key: cle,
    p_max: maximum,
    p_window: fenetre,
  });
  if (error) throw new AppError("limite", "Service momentanément indisponible. Réessayez dans un instant.", 503);
  return data === true;
}

export async function journaliser(
  type: string,
  details: { entreprise?: string; utilisateur?: string; contexte?: ContexteRequete; metadonnees?: Record<string, unknown> },
) {
  await creerClientAdmin().rpc("log_security_event", {
    p_type: type,
    p_business: details.entreprise,
    p_user: details.utilisateur,
    p_ip_hmac: details.contexte?.ipHmac ?? undefined,
    p_device_hmac: details.contexte?.appareilHmac ?? undefined,
    p_metadata: (details.metadonnees ?? {}) as never,
  });
}
