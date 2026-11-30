"use client";

import { useState, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Label, Select } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { FONT_PAIRS } from "@/themes/fonts";
import { listerThemes, THEMES } from "@/themes/registry";
import { configParDefaut, storefrontConfigSchema, type StorefrontConfig } from "@/themes/schema";
import { BUTTON_SHAPES, DISPLAY_MODES, type ButtonShape, type DisplayMode, type ThemeId } from "@/themes/types";
import { ApercuBoutique } from "./apercu-boutique";

const FORMES: Record<ButtonShape, string> = { pill: "Pilule", rounded: "Arrondi", square: "Carré" };
const MODES: Record<DisplayMode, string> = { illustrations: "Illustrations", photos: "Photos", hybrid: "Hybride" };

function Case({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (valeur: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-heading">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(evenement) => onChange(evenement.target.checked)}
        className="size-5 accent-[var(--focus)]"
      />
      {label}
    </label>
  );
}

function Groupe({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium text-heading">{titre}</legend>
      {children}
    </fieldset>
  );
}

export function AtelierThemes() {
  const [config, setConfig] = useState<StorefrontConfig>(() => configParDefaut());
  const [mobile, setMobile] = useState(false);
  const theme = THEMES[config.themeId];
  const validation = storefrontConfigSchema.safeParse(config);

  const modifier = (changement: Partial<StorefrontConfig>) => setConfig((actuelle) => ({ ...actuelle, ...changement }));

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
      <div className="flex flex-col gap-5">
        <Groupe titre="Thème">
          <div className="grid grid-cols-2 gap-2">
            {listerThemes().map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={option.id === config.themeId}
                onClick={() => setConfig(configParDefaut(option.id as ThemeId))}
                className={cn(
                  "flex min-h-11 flex-col items-start gap-2 rounded-input border p-2 text-left text-sm",
                  option.id === config.themeId ? "border-heading bg-surface-raised" : "border-border bg-surface",
                )}
              >
                <span className="flex gap-1" aria-hidden="true">
                  {[option.colors.bg, option.colors.primary, option.colors.surface, option.colors.price].map((couleur, index) => (
                    <span key={index} className="size-4 rounded-full border border-black/10" style={{ background: couleur }} />
                  ))}
                </span>
                {option.name}
              </button>
            ))}
          </div>
          <p className="text-sm text-text-muted">{theme.description}</p>
        </Groupe>

        <Groupe titre="Couleur principale">
          <div className="flex flex-wrap gap-2">
            {theme.allowedAccents.map((accent) => {
              const actif = (config.accentPrimary ?? theme.allowedAccents[0]?.id) === accent.id;
              return (
                <button
                  key={accent.id}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => modifier({ accentPrimary: accent.id })}
                  className={cn(
                    "min-h-11 rounded-button border-2 px-3 text-sm",
                    actif ? "border-heading" : "border-transparent",
                  )}
                  style={{ background: accent.color, color: accent.foreground }}
                >
                  {accent.label}
                </button>
              );
            })}
          </div>
        </Groupe>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="forme">Boutons</Label>
            <Select
              id="forme"
              value={config.buttonShape ?? theme.buttons.shape}
              onChange={(evenement) => modifier({ buttonShape: evenement.target.value as ButtonShape })}
            >
              {BUTTON_SHAPES.map((forme) => (
                <option key={forme} value={forme}>
                  {FORMES[forme]}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="polices">Typographie</Label>
            <Select
              id="polices"
              value={config.fontPairId ?? ""}
              onChange={(evenement) => modifier({ fontPairId: evenement.target.value || undefined })}
            >
              <option value="">Celle du thème</option>
              {FONT_PAIRS.map((paire) => (
                <option key={paire.id} value={paire.id}>
                  {paire.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="mode">Visuels</Label>
            <Select
              id="mode"
              value={config.displayMode}
              onChange={(evenement) => modifier({ displayMode: evenement.target.value as DisplayMode })}
            >
              {DISPLAY_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {MODES[mode]}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="disposition">Disposition</Label>
            <Select
              id="disposition"
              value={config.layout}
              onChange={(evenement) => modifier({ layout: evenement.target.value as StorefrontConfig["layout"] })}
            >
              <option value="grid">Grille</option>
              <option value="list">Liste</option>
            </Select>
          </div>
        </div>

        <Groupe titre="Affichage">
          <Case id="descriptions" label="Afficher les descriptions" checked={config.showDescriptions} onChange={(valeur) => modifier({ showDescriptions: valeur })} />
          <Case
            id="compact"
            label="Cartes compactes"
            checked={config.cardSize === "compact"}
            onChange={(valeur) => modifier({ cardSize: valeur ? "compact" : "comfortable" })}
          />
          <Case
            id="decorations"
            label="Décorations"
            checked={config.decorations.enabled}
            onChange={(valeur) => modifier({ decorations: { ...config.decorations, enabled: valeur } })}
          />
          <Case
            id="motif"
            label="Motif de fond"
            checked={config.decorations.pattern}
            onChange={(valeur) => modifier({ decorations: { ...config.decorations, pattern: valeur } })}
          />
          <Case id="mobile" label="Largeur mobile (390 px)" checked={mobile} onChange={setMobile} />
        </Groupe>

        <p className="text-sm text-text-muted">
          En mode photos ou hybride, l’aperçu affiche les stickers : aucun produit d’exemple n’a de photo.
        </p>
      </div>

      <div className={cn("w-full", mobile && "mx-auto max-w-[390px]")}>
        {validation.success ? (
          <ApercuBoutique config={validation.data} />
        ) : (
          <Alert ton="erreur">Cette combinaison de réglages est refusée par le schéma.</Alert>
        )}
      </div>
    </div>
  );
}
