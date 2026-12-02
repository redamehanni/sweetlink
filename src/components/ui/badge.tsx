import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const tons = {
  neutre: "bg-badge text-badge-fg",
  succes: "bg-success-soft text-success-fg",
  erreur: "bg-danger-soft text-danger-text",
  avertissement: "bg-warning-soft text-warning-fg",
  information: "bg-info-soft text-info-fg",
  indisponible: "bg-unavailable-soft text-unavailable-fg",
  encre: "bg-encre text-ivoire",
} as const;

export type TonBadge = keyof typeof tons;

export function Badge({
  ton = "neutre",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { ton?: TonBadge }) {
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center gap-1.5 rounded-[3px] px-2 py-0.5 text-[0.72rem] font-semibold tracking-[0.04em]",
        tons[ton],
        className,
      )}
      {...props}
    />
  );
}
