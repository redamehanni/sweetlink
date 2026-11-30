import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const tons = {
  neutre: "bg-badge text-badge-fg",
  succes: "bg-success-soft text-success-fg",
  erreur: "bg-danger-soft text-danger-text",
  avertissement: "bg-warning-soft text-warning-fg",
  information: "bg-info-soft text-info-fg",
  indisponible: "bg-unavailable-soft text-unavailable-fg",
  beurre: "bg-butter text-chocolate",
  sauge: "bg-sage text-chocolate",
} as const;

export type TonBadge = keyof typeof tons;

/** pastille : capsule arrondie ; etiquette : étiquette suspendue à œillet. */
export function Badge({
  ton = "neutre",
  forme = "pastille",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { ton?: TonBadge; forme?: "pastille" | "etiquette" }) {
  return (
    <span
      className={cn(
        forme === "etiquette"
          ? "sl-etiquette"
          : "inline-flex min-h-6 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold",
        tons[ton],
        className,
      )}
      {...props}
    />
  );
}
