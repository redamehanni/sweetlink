import { Check, CircleAlert, Info, TriangleAlert } from "lucide-react";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const tons = {
  erreur: { classes: "border-danger/35 bg-danger-soft text-danger-text", icone: CircleAlert, pastille: "bg-danger text-danger-fg" },
  avertissement: {
    classes: "border-warning/45 bg-warning-soft text-warning-fg",
    icone: TriangleAlert,
    pastille: "bg-butter text-warning-fg",
  },
  information: { classes: "border-info/35 bg-info-soft text-info-fg", icone: Info, pastille: "bg-surface-raised text-info-fg" },
  succes: { classes: "border-success/40 bg-success-soft text-success-fg", icone: Check, pastille: "bg-sage text-success-fg" },
} as const;

export function Alert({
  ton = "information",
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { ton?: keyof typeof tons }) {
  const { classes, icone: Icone, pastille } = tons[ton];
  return (
    <div
      role="alert"
      className={cn("flex items-start gap-3 rounded-input border-[1.5px] px-4 py-3 text-[0.95rem] leading-snug", classes, className)}
      {...props}
    >
      <span aria-hidden className={cn("mt-px grid size-6 shrink-0 place-items-center rounded-full", pastille)}>
        <Icone className="size-3.5" strokeWidth={2.6} />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">{children}</div>
    </div>
  );
}
