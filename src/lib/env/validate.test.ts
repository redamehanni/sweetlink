import { describe, expect, it } from "vitest";
import { validerEnvironnement } from "./validate";

const base = {
  APP_ENV: "development",
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "cle-publique-de-developpement-assez-longue",
};

describe("garde-fous d'environnement", () => {
  it("accepte le développement avec une clé Stripe de test", () => {
    const env = validerEnvironnement({
      ...base,
      STRIPE_SECRET_KEY: "sk_test_123",
      NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_test_123",
      SMS_CHANNEL: "dev-outbox",
    });
    expect(env.APP_ENV).toBe("development");
  });

  it("refuse une clé Stripe réelle hors production", () => {
    expect(() =>
      validerEnvironnement({
        ...base,
        APP_ENV: "staging",
        STRIPE_SECRET_KEY: "sk_live_123",
      }),
    ).toThrow(/réelle/);
  });

  it("refuse le paiement réel hors production", () => {
    expect(() =>
      validerEnvironnement({
        ...base,
        STRIPE_LIVE_ENABLED: "true",
      }),
    ).toThrow(/interdit/);
  });

  it("refuse une clé de test en production", () => {
    expect(() =>
      validerEnvironnement({
        ...base,
        APP_ENV: "production",
        STRIPE_SECRET_KEY: "sk_test_123",
        FRAUD_HMAC_SECRET: "x".repeat(32),
        SMS_CHANNEL: "brevo",
      }),
    ).toThrow(/test/);
  });

  it("refuse le canal SMS de développement en production", () => {
    expect(() =>
      validerEnvironnement({
        ...base,
        APP_ENV: "production",
        SMS_CHANNEL: "dev-outbox",
        FRAUD_HMAC_SECRET: "x".repeat(32),
      }),
    ).toThrow(/SMS/);
  });

  it("réserve les réponses Sirene enregistrées au développement", () => {
    expect(() =>
      validerEnvironnement({
        ...base,
        APP_ENV: "staging",
        SIRENE_CHANNEL: "fixtures",
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAAAAAAvraie",
        TURNSTILE_SECRET_KEY: "0x4AAAAAAAvraiesecrete",
      }),
    ).toThrow(/Sirene/);
  });

  it("exige Turnstile en recette", () => {
    expect(() => validerEnvironnement({ ...base, APP_ENV: "staging" })).toThrow(/Turnstile/);
  });

  it("refuse les clés Turnstile de test en production", () => {
    expect(() =>
      validerEnvironnement({
        ...base,
        APP_ENV: "production",
        SMS_CHANNEL: "brevo",
        BREVO_API_KEY: "cle-brevo",
        SIRENE_API_KEY: "cle-sirene",
        FRAUD_HMAC_SECRET: "x".repeat(32),
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
        TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
      }),
    ).toThrow(/Turnstile de test/);
  });

  it("accepte une production complète", () => {
    const env = validerEnvironnement({
      ...base,
      APP_ENV: "production",
      SMS_CHANNEL: "brevo",
      BREVO_API_KEY: "cle-brevo",
      SIRENE_CHANNEL: "insee",
      SIRENE_API_KEY: "cle-sirene",
      FRAUD_HMAC_SECRET: "x".repeat(32),
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAAAAAAvraie",
      TURNSTILE_SECRET_KEY: "0x4AAAAAAAvraiesecrete",
    });
    expect(env.SIRENE_CHANNEL).toBe("insee");
  });

  it("exige le secret antifraude en production", () => {
    expect(() =>
      validerEnvironnement({
        ...base,
        APP_ENV: "production",
        SMS_CHANNEL: "brevo",
      }),
    ).toThrow(/antifraude/);
  });
});
