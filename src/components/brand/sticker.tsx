import Image from "next/image";
import type { CSSProperties } from "react";
import {
  srcDecoration,
  srcObjet,
  type DecorationAquarelle,
  type ObjetAquarelle,
} from "@/illustrations/decorations";
import { ILLUSTRATIONS, type IllustrationId } from "@/illustrations/registry";
import { cn } from "@/lib/cn";

export type SourceSticker =
  | { illustration: IllustrationId }
  | { decoration: DecorationAquarelle }
  | { objet: ObjetAquarelle };

function source(sticker: SourceSticker) {
  if ("illustration" in sticker) return ILLUSTRATIONS[sticker.illustration].src;
  if ("decoration" in sticker) return srcDecoration(sticker.decoration);
  return srcObjet(sticker.objet);
}

/**
 * Sticker aquarelle de la bibliothèque. Toujours décoratif : il ne porte
 * aucune information et ne capte aucun clic.
 */
export function Sticker({
  taille = 64,
  inclinaison = 0,
  className,
  style,
  prioritaire = false,
  ...sticker
}: SourceSticker & {
  taille?: number;
  inclinaison?: number;
  className?: string;
  style?: CSSProperties;
  prioritaire?: boolean;
}) {
  return (
    <Image
      src={source(sticker)}
      alt=""
      aria-hidden
      width={taille}
      height={taille}
      priority={prioritaire}
      draggable={false}
      className={cn(
        "sl-sticker pointer-events-none select-none object-contain",
        className,
      )}
      style={{
        rotate: inclinaison ? `${inclinaison}deg` : undefined,
        width: taille,
        height: taille,
        ...style,
      }}
    />
  );
}
