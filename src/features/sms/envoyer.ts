import "server-only";
import { AppError } from "@/lib/errors";
import { lireEnvironnementServeur } from "@/lib/env/server";

const EXPEDITEUR = "SWEETLINK";

async function envoyerParBrevo(cle: string, e164: string, texte: string) {
  const reponse = await fetch("https://api.brevo.com/v3/transactionalSMS/send", {
    method: "POST",
    headers: { "api-key": cle, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: EXPEDITEUR,
      recipient: e164.replace(/^\+/, ""),
      content: texte,
      type: "transactional",
      tag: "verification-mobile",
    }),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (reponse.status !== 201) {
    throw new AppError("sms", "Le SMS n'a pas pu être envoyé. Réessayez dans quelques minutes.", 502);
  }
}

// Canal de développement : le SMS devient un email dans Mailpit (Supabase local).
// Refusé en production par la validation d'environnement.
async function envoyerVersMailpit(url: string, e164: string, texte: string) {
  const reponse = await fetch(`${url.replace(/\/$/, "")}/api/v1/send`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      From: { Email: "sms@sweetlink.local", Name: "SMS Sweet Link (développement)" },
      To: [{ Email: `${e164.replace(/^\+/, "")}@sms.sweetlink.local` }],
      Subject: `SMS pour ${e164}`,
      Text: texte,
      Tags: ["sms"],
    }),
    signal: AbortSignal.timeout(5000),
    cache: "no-store",
  });
  if (!reponse.ok) {
    throw new AppError("sms", "Le canal SMS de développement ne répond pas. Supabase local est-il démarré ?", 502);
  }
}

export async function envoyerSms(e164: string, texte: string) {
  const env = lireEnvironnementServeur();
  const canal = env.SMS_CHANNEL ?? "dev-outbox";

  if (canal === "brevo") {
    if (!env.BREVO_API_KEY) throw new AppError("configuration", "L'envoi de SMS n'est pas configuré.", 503);
    await envoyerParBrevo(env.BREVO_API_KEY, e164, texte);
    return;
  }

  if (env.APP_ENV === "production") {
    throw new AppError("configuration", "Canal SMS invalide en production.", 500);
  }
  await envoyerVersMailpit(env.SMS_DEV_OUTBOX_URL ?? "http://127.0.0.1:54324", e164, texte);
}
