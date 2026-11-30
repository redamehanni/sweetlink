import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DECORATIONS_AQUARELLE, OBJETS_AQUARELLE, srcDecoration, srcObjet } from "./decorations";
import { CATEGORIES_ILLUSTRATION, ILLUSTRATIONS, listerIllustrations, trouverIllustration } from "./registry";
import { resolveProductVisual } from "./resolve-visual";

const PUBLIC = path.resolve(__dirname, "../../public");

function verifierSticker(src: string) {
  const fichier = path.join(PUBLIC, src);
  expect(existsSync(fichier)).toBe(true);
  expect(statSync(fichier).size).toBeLessThan(40 * 1024);
  const entete = readFileSync(fichier).subarray(0, 16).toString("latin1");
  expect(entete.slice(0, 4)).toBe("RIFF");
  expect(entete.slice(8, 12)).toBe("WEBP");
  // VP8X porte le drapeau de transparence ; VP8 simple n'a pas d'alpha.
  expect(entete.slice(12, 16)).toBe("VP8X");
}

describe("bibliothèque d'illustrations", () => {
  it.each(listerIllustrations().map((illustration) => [illustration.id, illustration.src]))(
    "%s existe, est un WebP transparent de moins de 40 Ko",
    (_id, src) => verifierSticker(src),
  );

  it.each([...DECORATIONS_AQUARELLE.map(srcDecoration), ...OBJETS_AQUARELLE.map(srcObjet)])(
    "décoration %s présente et transparente",
    (src) => verifierSticker(src),
  );

  it("donne un sticker par défaut existant à chaque catégorie", () => {
    for (const categorie of Object.values(CATEGORIES_ILLUSTRATION)) {
      expect(ILLUSTRATIONS[categorie.parDefaut]).toBeDefined();
    }
  });

  it("n'utilise jamais un alias déjà pris par un identifiant", () => {
    const alias = listerIllustrations().flatMap((illustration) => illustration.aliases ?? []);
    expect(new Set(alias).size).toBe(alias.length);
    for (const nom of alias) expect(Object.hasOwn(ILLUSTRATIONS, nom)).toBe(false);
  });

  it("résout un alias vers l'illustration la plus proche", () => {
    expect(trouverIllustration("panini")?.id).toBe("sandwich");
    expect(trouverIllustration("inconnu")).toBeNull();
  });
});

describe("visuel d'un produit", () => {
  const photo = "https://exemple.test/croissant.webp";

  it("affiche le sticker en mode illustrations, même avec une photo", () => {
    const visuel = resolveProductVisual({ illustrationId: "croissant_classic", photoUrl: photo }, "illustrations");
    expect(visuel.type).toBe("illustration");
  });

  it("préfère la photo en mode photos", () => {
    expect(resolveProductVisual({ illustrationId: "croissant_classic", photoUrl: photo }, "photos")).toEqual({
      type: "photo",
      src: photo,
    });
  });

  it("revient au sticker en mode photos quand il n'y a pas de photo", () => {
    const visuel = resolveProductVisual({ illustrationId: "flan" }, "photos");
    expect(visuel.type === "illustration" && visuel.illustration.id).toBe("flan");
  });

  it("respecte le choix du produit en mode hybride", () => {
    const visuel = resolveProductVisual({ illustrationId: "flan", imageMode: "illustration", photoUrl: photo }, "hybrid");
    expect(visuel.type).toBe("illustration");
    expect(resolveProductVisual({ illustrationId: "flan", imageMode: "auto", photoUrl: photo }, "hybrid").type).toBe("photo");
  });

  it("n'est jamais vide : sticker de catégorie, puis repli final", () => {
    const categorie = resolveProductVisual({ illustrationId: "inconnu", categorieIllustrationId: "cafe" }, "illustrations");
    expect(categorie.type === "illustration" && categorie.illustration.id).toBe("cafe");
    const rien = resolveProductVisual({}, "photos");
    expect(rien.type === "illustration" && rien.illustration.id).toBe("croissant_classic");
  });
});
