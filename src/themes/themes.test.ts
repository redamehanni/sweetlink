import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { contraste, estHex, SEUIL_TEXTE } from "@/lib/color/contrast";
import {
  listerThemes,
  listerThemesArchives,
  THEME_PAR_DEFAUT,
  THEMES,
} from "./registry";
import { resolveTheme } from "./resolve";
import {
  configAffichee,
  configParDefaut,
  lireConfig,
  storefrontConfigSchema,
} from "./schema";
import { THEME_IDS, type SemanticColors } from "./types";

const PAIRES: [keyof SemanticColors, keyof SemanticColors][] = [
  ["onBg", "bg"],
  ["onBgMuted", "bg"],
  ["onBg", "bgMuted"],
  ["onBgMuted", "bgMuted"],
  ["text", "surface"],
  ["textMuted", "surface"],
  ["heading", "surface"],
  ["price", "surface"],
  ["text", "surfaceRaised"],
  ["textMuted", "surfaceRaised"],
  ["price", "surfaceRaised"],
  ["primaryFg", "primary"],
  ["secondaryFg", "secondary"],
  ["badgeFg", "badge"],
];

describe("thèmes", () => {
  it("enregistre tous les thèmes, archivés compris", () => {
    expect(Object.keys(THEMES).sort()).toEqual([...THEME_IDS].sort());
  });

  it("ne propose que Maison, les autres restent archivés", () => {
    expect(listerThemes().map((theme) => theme.id)).toEqual(["maison"]);
    expect(listerThemesArchives()).toHaveLength(THEME_IDS.length - 1);
    expect(THEME_PAR_DEFAUT).toBe("maison");
  });

  for (const theme of Object.values(THEMES)) {
    describe(theme.name, () => {
      it("n'utilise que des couleurs hexadécimales", () => {
        for (const valeur of Object.values(theme.colors))
          expect(estHex(valeur)).toBe(true);
      });

      it.each(PAIRES)("%s sur %s respecte le contraste AA", (texte, fond) => {
        expect(
          contraste(theme.colors[texte], theme.colors[fond]),
        ).toBeGreaterThanOrEqual(SEUIL_TEXTE);
      });

      it("propose des couleurs d'accent lisibles", () => {
        expect(theme.allowedAccents.length).toBeGreaterThan(0);
        for (const accent of theme.allowedAccents) {
          expect(
            contraste(accent.foreground, accent.color),
            accent.id,
          ).toBeGreaterThanOrEqual(SEUIL_TEXTE);
        }
      });

      it("produit une configuration par défaut valide", () => {
        expect(
          storefrontConfigSchema.safeParse(configParDefaut(theme.id)).success,
        ).toBe(true);
      });
    });
  }
});

describe("jetons de la marque", () => {
  const css = readFileSync(
    path.resolve(__dirname, "../app/globals.css"),
    "utf8",
  );
  const racine = css.slice(
    css.indexOf(":root"),
    css.indexOf("}", css.indexOf(":root")),
  );
  const lire = (nom: string) => {
    const valeur = new RegExp(`--${nom}:\\s*(#[0-9a-fA-F]{6});`).exec(
      racine,
    )?.[1];
    if (!valeur) throw new Error(`Jeton absent : --${nom}`);
    return valeur;
  };

  it.each([
    ["text", "bg"],
    ["text-muted", "bg"],
    ["text", "surface"],
    ["text-muted", "surface"],
    ["price", "surface"],
    ["price", "bg"],
    ["primary-fg", "primary"],
    ["secondary-fg", "secondary"],
    ["badge-fg", "badge"],
  ])("--%s sur --%s respecte le contraste AA", (texte, fond) => {
    expect(contraste(lire(texte), lire(fond))).toBeGreaterThanOrEqual(
      SEUIL_TEXTE,
    );
  });
});

describe("badges et alertes d'état", () => {
  const css = readFileSync(
    path.resolve(__dirname, "../app/globals.css"),
    "utf8",
  );
  const lire = (nom: string) => {
    const valeur = new RegExp(`--${nom}:\\s*(#[0-9a-fA-F]{6});`).exec(css)?.[1];
    if (!valeur) throw new Error(`Jeton absent : --${nom}`);
    return valeur;
  };
  it.each([
    ["success-fg", "success-soft"],
    ["error-text", "error-soft"],
    ["warning-fg", "warning-soft"],
    ["info-fg", "info-soft"],
    ["unavailable-fg", "unavailable-soft"],
    ["error-fg", "error"],
  ])("--%s sur --%s respecte le contraste AA", (texte, fond) => {
    expect(contraste(lire(texte), lire(fond))).toBeGreaterThanOrEqual(
      SEUIL_TEXTE,
    );
  });

  it("le texte d'erreur reste lisible sur chaque surface de thème", () => {
    for (const theme of Object.values(THEMES)) {
      expect(
        contraste(lire("error-text"), theme.colors.surface),
        theme.name,
      ).toBeGreaterThanOrEqual(SEUIL_TEXTE);
    }
  });
});

describe("palette officielle", () => {
  const css = readFileSync(
    path.resolve(__dirname, "../app/globals.css"),
    "utf8",
  );
  it.each([
    ["ivoire", "#f6f1ea"],
    ["lin", "#ede6dc"],
    ["pierre", "#ddd2c4"],
    ["blanc", "#fffdf9"],
    ["encre", "#2a1c16"],
    ["encre-douce", "#6b5a4f"],
    ["bordeaux", "#6e2433"],
    ["olive", "#4c5338"],
  ])("--sl-%s vaut %s", (nom, valeur) => {
    expect(css).toContain(`--sl-${nom}: ${valeur};`);
  });

  it("ne mélange pas de bleu technologique ni de néon dans les thèmes", () => {
    for (const theme of Object.values(THEMES)) {
      for (const [role, valeur] of Object.entries(theme.colors)) {
        const n = Number.parseInt(valeur.slice(1), 16);
        const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
        expect(b > r + 20 && b > g, `${theme.name} ${role}`).toBe(false);
      }
    }
  });
});

describe("préférences du commerçant", () => {
  it("refuse une couleur qui n'appartient pas au thème", () => {
    const resultat = storefrontConfigSchema.safeParse({
      ...configParDefaut("pastry_studio"),
      accentPrimary: "bonbon",
    });
    expect(resultat.success).toBe(false);
  });

  it("refuse une propriété CSS libre", () => {
    const resultat = storefrontConfigSchema.safeParse({
      ...configParDefaut(),
      css: "body{display:none}",
    });
    expect(resultat.success).toBe(false);
  });

  it("refuse une image hors du dossier de l'entreprise", () => {
    const resultat = storefrontConfigSchema.safeParse({
      ...configParDefaut(),
      logoPath: "../secret.png",
    });
    expect(resultat.success).toBe(false);
  });

  it("revient au thème par défaut si la configuration enregistrée est illisible", () => {
    expect(lireConfig({ themeId: "inconnu" })).toEqual({
      config: configParDefaut(),
      valide: false,
    });
  });

  it("applique l'accent et la forme de bouton choisis", () => {
    const resolu = resolveTheme({
      ...configParDefaut(),
      accentPrimary: "olive",
      buttonShape: "pill",
    });
    expect(resolu.style["--primary"]).toBe("#4C5338");
    expect(resolu.style["--sl-radius-button"]).toBe("999px");
  });

  it("retire le papier texturé quand le commerçant le désactive", () => {
    const base = configParDefaut();
    const resolu = resolveTheme({
      ...base,
      decorations: { ...base.decorations, pattern: false },
    });
    expect(resolu.attributs["data-paper"]).toBe("lisse");
  });

  it("change réellement de police avec une paire choisie", () => {
    const resolu = resolveTheme({ ...configParDefaut(), fontPairId: "retro" });
    expect(resolu.style["--theme-font-display"]).toContain("--font-young");
  });
});

describe("thèmes archivés", () => {
  it("affiche une boutique enregistrée sur un thème archivé avec Maison", () => {
    const stockee = {
      ...configParDefaut("sweet_pink"),
      accentPrimary: "fraise",
    };
    const affichee = configAffichee(stockee);
    expect(affichee.themeId).toBe("maison");
    expect(storefrontConfigSchema.safeParse(affichee).success).toBe(true);
    expect(resolveTheme(stockee).attributs["data-theme"]).toBe("maison");
  });

  it("affiche les photos d'une boutique restée sur le réglage « illustrations » d'un ancien thème", () => {
    const stockee = configParDefaut("scrap_cooking");
    expect(stockee.displayMode).toBe("illustrations");
    expect(configAffichee(stockee).displayMode).toBe("hybrid");
  });

  it("garde les choix du commerçant qui ne dépendent pas du thème", () => {
    const stockee = {
      ...configParDefaut("pastry_studio"),
      logoPath: "entreprise/logo.webp",
      coverPath: "entreprise/couverture.webp",
      showDescriptions: false,
    };
    const affichee = configAffichee(stockee);
    expect(affichee.logoPath).toBe(stockee.logoPath);
    expect(affichee.coverPath).toBe(stockee.coverPath);
    expect(affichee.showDescriptions).toBe(false);
    expect(affichee.displayMode).toBe(stockee.displayMode);
  });

  it("ne modifie pas la configuration enregistrée", () => {
    const stockee = configParDefaut("sweet_pink");
    const copie = structuredClone(stockee);
    configAffichee(stockee);
    expect(stockee).toEqual(copie);
  });
});
