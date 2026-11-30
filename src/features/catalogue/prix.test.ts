import { describe, expect, it } from "vitest";
import { formaterPrix, lirePrixCentimes, saisirPrix } from "./prix";

describe("prix du catalogue", () => {
  it("lit un montant en euros avec virgule, point ou symbole", () => {
    expect(lirePrixCentimes("1,30")).toBe(130);
    expect(lirePrixCentimes("1.3")).toBe(130);
    expect(lirePrixCentimes("12")).toBe(1200);
    expect(lirePrixCentimes(" 4,50 € ")).toBe(450);
  });

  it("refuse un montant ambigu ou trop élevé", () => {
    expect(lirePrixCentimes("")).toBeNull();
    expect(lirePrixCentimes("1,234")).toBeNull();
    expect(lirePrixCentimes("-1")).toBeNull();
    expect(lirePrixCentimes("10000")).toBeNull();
    expect(lirePrixCentimes("gratuit")).toBeNull();
  });

  it("réécrit le montant pour le champ", () => {
    expect(saisirPrix(130)).toBe("1,30");
    expect(saisirPrix(1200)).toBe("12");
    expect(formaterPrix(145).replace(/\s/gu, "")).toBe("1,45€");
  });
});
