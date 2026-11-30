import { z } from "zod";

const secretOptionnel = z
  .string()
  .optional()
  .transform((valeur) => (valeur && valeur.trim().length > 0 ? valeur.trim() : undefined));

const schema = z
  .object({
    APP_ENV: z.enum(["development", "staging", "production"]),
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
    SUPABASE_SERVICE_ROLE_KEY: secretOptionnel,
    STRIPE_SECRET_KEY: secretOptionnel,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: secretOptionnel,
    STRIPE_LIVE_ENABLED: z.enum(["true", "false"]).optional(),
    SMS_CHANNEL: z.enum(["dev-outbox", "brevo"]).optional(),
    SMS_DAILY_CAP: z.coerce.number().int().min(1).max(100000).optional(),
    SMS_DEV_OUTBOX_URL: z.url().optional(),
    BREVO_API_KEY: secretOptionnel,
    EMAIL_FROM: secretOptionnel,
    CRON_SECRET: secretOptionnel,
    SIRENE_CHANNEL: z.enum(["insee", "fixtures"]).optional(),
    SIRENE_API_KEY: secretOptionnel,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: secretOptionnel,
    TURNSTILE_SECRET_KEY: secretOptionnel,
    FRAUD_HMAC_SECRET: secretOptionnel,
  })
  .superRefine((valeur, contexte) => {
    const production = valeur.APP_ENV === "production";
    const live = valeur.STRIPE_LIVE_ENABLED === "true";

    if (live && !production) {
      contexte.addIssue({
        code: "custom",
        path: ["STRIPE_LIVE_ENABLED"],
        message: "Le paiement réel est interdit en dehors de la production.",
      });
    }

    if (valeur.STRIPE_SECRET_KEY?.startsWith("sk_live_") && !production) {
      contexte.addIssue({
        code: "custom",
        path: ["STRIPE_SECRET_KEY"],
        message: "Une clé Stripe réelle ne peut pas être utilisée en développement ou en recette.",
      });
    }

    if (production && valeur.STRIPE_SECRET_KEY?.startsWith("sk_test_")) {
      contexte.addIssue({
        code: "custom",
        path: ["STRIPE_SECRET_KEY"],
        message: "La production refuse une clé Stripe de test.",
      });
    }

    if (production && valeur.STRIPE_SECRET_KEY?.startsWith("sk_live_") && !live) {
      contexte.addIssue({
        code: "custom",
        path: ["STRIPE_LIVE_ENABLED"],
        message: "Une clé Stripe réelle exige STRIPE_LIVE_ENABLED=true.",
      });
    }

    if (!production && valeur.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith("pk_live_")) {
      contexte.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"],
        message: "Une clé publique Stripe réelle ne peut pas être utilisée hors production.",
      });
    }

    if (production && valeur.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith("pk_test_")) {
      contexte.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"],
        message: "La production refuse une clé publique Stripe de test.",
      });
    }

    if (production && valeur.SMS_CHANNEL === "dev-outbox") {
      contexte.addIssue({
        code: "custom",
        path: ["SMS_CHANNEL"],
        message: "Le canal SMS de développement est interdit en production.",
      });
    }

    if (production && !valeur.FRAUD_HMAC_SECRET) {
      contexte.addIssue({
        code: "custom",
        path: ["FRAUD_HMAC_SECRET"],
        message: "Le secret antifraude est obligatoire en production.",
      });
    }

    if (valeur.SIRENE_CHANNEL === "fixtures" && valeur.APP_ENV !== "development") {
      contexte.addIssue({
        code: "custom",
        path: ["SIRENE_CHANNEL"],
        message: "Les réponses Sirene enregistrées sont réservées au développement local.",
      });
    }

    if (production && !valeur.SIRENE_API_KEY) {
      contexte.addIssue({
        code: "custom",
        path: ["SIRENE_API_KEY"],
        message: "La clé de l'API Sirene est obligatoire en production.",
      });
    }

    if (production && valeur.SMS_CHANNEL === "brevo" && !valeur.BREVO_API_KEY) {
      contexte.addIssue({
        code: "custom",
        path: ["BREVO_API_KEY"],
        message: "La clé Brevo est obligatoire pour envoyer des SMS en production.",
      });
    }

    if (valeur.APP_ENV !== "development" && (!valeur.TURNSTILE_SECRET_KEY || !valeur.NEXT_PUBLIC_TURNSTILE_SITE_KEY)) {
      contexte.addIssue({
        code: "custom",
        path: ["TURNSTILE_SECRET_KEY"],
        message: "Les clés Turnstile sont obligatoires en recette et en production.",
      });
    }

    if (
      production &&
      [valeur.TURNSTILE_SECRET_KEY, valeur.NEXT_PUBLIC_TURNSTILE_SITE_KEY].some((cle) => cle && /^[123]x0{10}/.test(cle))
    ) {
      contexte.addIssue({
        code: "custom",
        path: ["TURNSTILE_SECRET_KEY"],
        message: "La production refuse les clés Turnstile de test.",
      });
    }

    if (valeur.FRAUD_HMAC_SECRET && valeur.FRAUD_HMAC_SECRET.length < 32) {
      contexte.addIssue({
        code: "custom",
        path: ["FRAUD_HMAC_SECRET"],
        message: "Le secret antifraude doit contenir au moins 32 caractères.",
      });
    }
  });

export type EnvironnementServeur = z.infer<typeof schema>;

export function validerEnvironnement(source: Record<string, string | undefined>): EnvironnementServeur {
  const resultat = schema.safeParse({
    APP_ENV: source.APP_ENV,
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: source.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: source.SUPABASE_SERVICE_ROLE_KEY,
    STRIPE_SECRET_KEY: source.STRIPE_SECRET_KEY,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: source.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    STRIPE_LIVE_ENABLED: source.STRIPE_LIVE_ENABLED,
    SMS_CHANNEL: source.SMS_CHANNEL,
    SMS_DAILY_CAP: source.SMS_DAILY_CAP,
    SMS_DEV_OUTBOX_URL: source.SMS_DEV_OUTBOX_URL,
    BREVO_API_KEY: source.BREVO_API_KEY,
    EMAIL_FROM: source.EMAIL_FROM,
    CRON_SECRET: source.CRON_SECRET,
    SIRENE_CHANNEL: source.SIRENE_CHANNEL,
    SIRENE_API_KEY: source.SIRENE_API_KEY,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: source.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    TURNSTILE_SECRET_KEY: source.TURNSTILE_SECRET_KEY,
    FRAUD_HMAC_SECRET: source.FRAUD_HMAC_SECRET,
  });

  if (!resultat.success) {
    throw new Error(resultat.error.issues.map((probleme) => probleme.message).join(" "));
  }

  return resultat.data;
}
