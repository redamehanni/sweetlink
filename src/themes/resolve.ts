import { FONT_PAIRS, pileDePolices } from "./fonts";
import { THEMES } from "./registry";
import { configAffichee, type StorefrontConfig } from "./schema";
import type { ButtonShape, ThemePreset } from "./types";

const RAYONS_BOUTON: Record<ButtonShape, string> = { pill: "999px", rounded: "14px", square: "4px" };
const RAYONS_CHAMP: Record<ButtonShape, string> = { pill: "16px", rounded: "12px", square: "4px" };
const OMBRES = {
  none: "none",
  soft: "0 1px 0 rgb(101 70 56 / 0.04), 0 12px 26px -18px rgb(101 70 56 / 0.45)",
  flat: "4px 4px 0 rgb(74 50 41 / 0.28)",
} as const;

export type ThemeResolu = {
  theme: ThemePreset;
  style: Record<`--${string}`, string>;
  attributs: Record<`data-${string}`, string>;
};

export function resolveTheme(configStockee: StorefrontConfig): ThemeResolu {
  const config = configAffichee(configStockee);
  const theme = THEMES[config.themeId];
  const couleurs = { ...theme.colors };

  const principal = theme.allowedAccents.find((accent) => accent.id === config.accentPrimary);
  if (principal) {
    couleurs.primary = principal.color;
    couleurs.primaryFg = principal.foreground;
  }
  const secondaire = theme.allowedAccents.find((accent) => accent.id === config.accentSecondary);
  if (secondaire) {
    couleurs.secondary = secondaire.color;
    couleurs.secondaryFg = secondaire.foreground;
  }

  const paire = FONT_PAIRS.find((option) => option.id === config.fontPairId);
  const display = paire?.display ?? theme.typography.display;
  const body = paire?.body ?? theme.typography.body;
  const forme = config.buttonShape ?? theme.buttons.shape;
  const papier = config.decorations.pattern ? theme.background.paper : "lisse";

  return {
    theme,
    style: {
      "--bg": couleurs.bg,
      "--bg-muted": couleurs.bgMuted,
      "--surface": couleurs.surface,
      "--surface-raised": couleurs.surfaceRaised,
      "--on-bg": couleurs.onBg,
      "--on-bg-muted": couleurs.onBgMuted,
      "--text": couleurs.text,
      "--text-muted": couleurs.textMuted,
      "--heading": couleurs.heading,
      "--price": couleurs.price,
      "--primary": couleurs.primary,
      "--primary-fg": couleurs.primaryFg,
      "--secondary": couleurs.secondary,
      "--secondary-fg": couleurs.secondaryFg,
      "--border": couleurs.border,
      "--focus": couleurs.focus,
      "--badge": couleurs.badge,
      "--badge-fg": couleurs.badgeFg,
      "--sticker-bg": couleurs.stickerBg,
      "--pattern-color": couleurs.pattern,
      "--tape": couleurs.tape,
      "--sl-radius-card": `${theme.cards.radius}px`,
      "--sl-radius-button": RAYONS_BOUTON[forme],
      "--sl-radius-input": RAYONS_CHAMP[forme],
      "--shadow-card": OMBRES[theme.cards.shadow],
      "--theme-font-display": pileDePolices(display),
      "--theme-font-body": pileDePolices(body),
      "--heading-case": theme.typography.headingCase === "uppercase" ? "uppercase" : "none",
      "--heading-weight": String(theme.typography.headingWeight),
      "--tracking-display": theme.typography.tracking === "wide" ? "0.05em" : "normal",
      "--card-ratio": theme.cards.imageRatio === "4:5" ? "4 / 5" : "1 / 1",
    },
    attributs: {
      "data-theme": theme.id,
      "data-button-style": theme.buttons.style,
      "data-card-style": theme.cards.style,
      "data-nav-style": theme.navigation,
      "data-paper": papier,
      "data-layout": config.layout,
      "data-card-size": config.cardSize,
    },
  };
}
