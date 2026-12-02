import { Check, CircleAlert, Info, TriangleAlert } from "lucide-react";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const tons = {
  erreur: { classes: "border-danger bg-danger-soft text-danger-text", icone: CircleAlert },
  avertissement: { classes: "border-warning bg-warning-soft text-warning-fg", icone: TriangleAlert },
  information: { classes: "border-info bg-info-soft text-info-fg", icone: Info },
  succes: { classes: "border-success bg-success-soft text-success-fg", icone: Check },
} as const;

export function Alert({
  ton = "information",
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { ton?: keyof typeof tons }) {
  const { classes, icone: Icone } = tons[ton];
  return (
    <div
      role="alert"
      className={cn("flex items-start gap-3 rounded-[3px] border-l-2 px-4 py-3 text-[0.95rem] leading-snug", classes, className)}
      {...props}
    >
      <Icone aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
