import { describe, expect, it } from "vitest";
import {
  chiffrer,
  dechiffrer,
  egalesEnTempsConstant,
  empreinteOtp,
  genererCodeOtp,
  hmac,
  lireJetonSigne,
  prefixeIp,
  signerJeton,
} from "./crypto";

const secret = "secret-de-test-uniquement-pour-vitest-0123456789";

describe("HMAC", () => {
  it("dépend du contexte", () => {
    expect(hmac(secret, "email", "a@b.fr")).not.toBe(hmac(secret, "phone", "a@b.fr"));
    expect(hmac(secret, "email", "a@b.fr")).toBe(hmac(secret, "email", "a@b.fr"));
  });

  it("dépend du secret", () => {
    expect(hmac(secret, "email", "a@b.fr")).not.toBe(hmac(`${secret}x`, "email", "a@b.fr"));
  });
});

describe("codes SMS", () => {
  it("génère six chiffres", () => {
    for (let i = 0; i < 200; i++) {
      expect(genererCodeOtp()).toMatch(/^[0-9]{6}$/);
    }
  });

  it("lie l'empreinte à l'utilisateur et au numéro", () => {
    const base = empreinteOtp(secret, "u1", "+33612345678", "123456");
    expect(empreinteOtp(secret, "u2", "+33612345678", "123456")).not.toBe(base);
    expect(empreinteOtp(secret, "u1", "+33612345679", "123456")).not.toBe(base);
    expect(empreinteOtp(secret, "u1", "+33612345678", "123457")).not.toBe(base);
  });

  it("compare sans fuite de longueur", () => {
    expect(egalesEnTempsConstant("abc", "abc")).toBe(true);
    expect(egalesEnTempsConstant("abc", "abd")).toBe(false);
    expect(egalesEnTempsConstant("abc", "abcd")).toBe(false);
  });
});

describe("chiffrement du mobile", () => {
  it("chiffre et déchiffre", () => {
    const valeur = chiffrer(secret, "+33612345678");
    expect(valeur).not.toContain("612345678");
    expect(dechiffrer(secret, valeur)).toBe("+33612345678");
  });

  it("refuse une valeur modifiée ou un autre secret", () => {
    const valeur = chiffrer(secret, "+33612345678");
    const modifiee = `${valeur.slice(0, -2)}${valeur.endsWith("A") ? "B" : "A"}${valeur.slice(-1)}`;
    expect(() => dechiffrer(secret, modifiee)).toThrow();
    expect(() => dechiffrer(`${secret}x`, valeur)).toThrow();
  });
});

describe("adresse IP tronquée", () => {
  it("tronque une IPv4 au /24", () => {
    expect(prefixeIp("203.0.113.42")).toBe("203.0.113.0/24");
    expect(prefixeIp("::ffff:203.0.113.42")).toBe("203.0.113.0/24");
  });

  it("tronque une IPv6 au /48", () => {
    expect(prefixeIp("2001:db8:85a3::8a2e:370:7334")).toBe("2001:0db8:85a3::/48");
    expect(prefixeIp("::1")).toBe("0000:0000:0000::/48");
  });

  it("refuse une valeur invalide", () => {
    expect(prefixeIp("999.1.1.1")).toBeNull();
    expect(prefixeIp("pas une ip")).toBeNull();
  });
});

describe("cookie d'appareil signé", () => {
  it("accepte uniquement sa propre signature", () => {
    const jeton = signerJeton(secret, "appareil-1");
    expect(lireJetonSigne(secret, jeton)).toBe("appareil-1");
    expect(lireJetonSigne(secret, jeton.replace("appareil-1", "appareil-2"))).toBeNull();
    expect(lireJetonSigne(`${secret}x`, jeton)).toBeNull();
    expect(lireJetonSigne(secret, undefined)).toBeNull();
  });
});
