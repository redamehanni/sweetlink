import { z } from "zod";
import { FONT_PAIRS } from "./fonts";
import { estThemeVisible, THEME_PAR_DEFAUT, THEMES } from "./registry";
import { BUTTON_SHAPES, DECORATION_IDS, DISPLAY_MODES, THEME_IDS, type ThemeId } from "./types";

export const STOREFRONT_SCHEMA_VERSION = 1;

const cheminMedia = z
  .string()
  .regex(/^businesses\/[0-9a-f-]{36}\/[a-z0-9/_-]+\.(webp|png|jpe?g)$/i, "Chemin d'image invalide");

const pairesIds = FONT_PAIRS.map((paire) => paire.id) as [string, ...string[]];

export const storefrontConfigSchema = z
  .strictObject({
    themeId: z.enum(THEME_IDS),
    accentPrimary: z.string().max(32).optional(),
    accentSecondary: z.string().max(32).optional(),
    buttonShape: z.enum(BUTTON_SHAPES).optional(),
    fontPairId: z.enum(pairesIds).optional(),
    displayMode: z.enum(DISPLAY_MODES),
    layout: z.enum(["grid", "list"]),
    cardSize: z.enum(["compact", "comfortable"]),
    showDescriptions: z.boolean(),
    featuredProductIds: z.array(z.uuid()).max(6),
    categoryOrder: z.array(z.uuid()).max(100),
    decorations: z.strictObject({
      enabled: z.boolean(),
      items: z.array(z.enum(DECORATION_IDS)).max(4),
      titleOrnament: z.enum(DECORATION_IDS).nullable(),
      pattern: z.boolean(),
    }),
    coverPath: cheminMedia.optional(),
    logoPath: cheminMedia.optional(),
  })
  .superRefine((config, contexte) => {
    const accents = THEMES[config.themeId].allowedAccents.map((accent) => accent.id);
    for (const champ of ["accentPrimary", "accentSecondary"] as const) {
      const valeur = config[champ];
      if (valeur && !accents.includes(valeur)) {
        contexte.addIssue({
          code: "custom",
          path: [champ],
          message: "Cette couleur n'est pas proposée pour ce thème.",
        });
      }
    }
  });

export type StorefrontConfig = z.infer<typeof storefrontConfigSchema>;

export function configParDefaut(themeId: ThemeId = THEME_PAR_DEFAUT): StorefrontConfig {
  const theme = THEMES[themeId];
  return {
    themeId,
    displayMode: theme.defaultDisplayMode,
    layout: "grid",
    cardSize: "comfortable",
    showDescriptions: true,
    featuredProductIds: [],
    categoryOrder: [],
    decorations: {
      enabled: theme.decorations.length > 0,
      items: theme.decorations.slice(0, 4),
      titleOrnament: theme.decorations[0] ?? null,
      pattern: theme.background.paper !== "lisse",
    },
  };
}

/**
 * Config réellement affichée. Un thème mis en réserve est rendu avec le thème par défaut :
 * on garde les choix du commerçant (affichage, mise en page, images) et on remet à zéro
 * ce qui appartient au thème (accents, police, forme, décorations). Rien n'est réécrit en base.
 * « illustrations » était le réglage par défaut des anciens thèmes : il passe en hybride
 * pour que les photos déjà envoyées s'affichent.
 */
export function configAffichee(config: StorefrontConfig): StorefrontConfig {
  if (estThemeVisible(config.themeId)) return config;
  const defaut = configParDefaut();
  return {
    ...defaut,
    displayMode: config.displayMode === "illustrations" ? "hybrid" : config.displayMode,
    layout: config.layout,
    cardSize: config.cardSize,
    showDescriptions: config.showDescriptions,
    featuredProductIds: config.featuredProductIds,
    categoryOrder: config.categoryOrder,
    ...(config.coverPath ? { coverPath: config.coverPath } : {}),
    ...(config.logoPath ? { logoPath: config.logoPath } : {}),
  };
}

export function lireConfig(valeur: unknown): { config: StorefrontConfig; valide: boolean } {
  const resultat = storefrontConfigSchema.safeParse(valeur);
  if (resultat.success) return { config: resultat.data, valide: true };
  return { config: configParDefaut(), valide: false };
}
