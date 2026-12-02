import { bakeryClub } from "./presets/bakery-club";
import { chocoClub } from "./presets/choco-club";
import { maison } from "./presets/maison";
import { pastryStudio } from "./presets/pastry-studio";
import { scrapCooking } from "./presets/scrap-cooking";
import { strawberryMilk } from "./presets/strawberry-milk";
import { sweetPink } from "./presets/sweet-pink";
import { vanillaCream } from "./presets/vanilla-cream";
import type { ThemeId, ThemePreset } from "./types";

/** Tous les thèmes connus, y compris ceux mis en réserve : les configs enregistrées restent valides. */
export const THEMES: Record<ThemeId, ThemePreset> = {
  maison,
  scrap_cooking: scrapCooking,
  sweet_pink: sweetPink,
  vanilla_cream: vanillaCream,
  choco_club: chocoClub,
  strawberry_milk: strawberryMilk,
  bakery_club: bakeryClub,
  pastry_studio: pastryStudio,
};

/**
 * Thèmes proposés aux commerçants et affichés dans l'application.
 * Pour remettre un thème archivé en production, l'ajouter ici.
 */
export const THEMES_VISIBLES: readonly ThemeId[] = ["maison"];

export const THEME_PAR_DEFAUT: ThemeId = "maison";

export function estThemeVisible(id: ThemeId) {
  return THEMES_VISIBLES.includes(id);
}

export function listerThemes() {
  return THEMES_VISIBLES.map((id) => THEMES[id]);
}

export function listerThemesArchives() {
  return Object.values(THEMES).filter((theme) => !estThemeVisible(theme.id));
}
