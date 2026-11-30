import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** Tableau de gestion : lignes aérées, en-têtes discrets, défilement horizontal sur mobile. */
export function Tableau({ className, ...props }: HTMLAttributes<HTMLTableElement>) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className={cn("w-full border-separate border-spacing-y-1.5 text-left text-[0.95rem]", className)} {...props} />
    </div>
  );
}

export function TableauEntete({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn("px-3 pb-1 text-xs font-extrabold tracking-[0.08em] text-text-muted uppercase", className)}
      {...props}
    />
  );
}

export function TableauLigne({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn("group", className)} {...props} />;
}

export function TableauCellule({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn(
        "bg-surface-raised px-3 py-3 align-middle first:rounded-l-[14px] last:rounded-r-[14px] group-hover:bg-[color-mix(in_srgb,var(--sl-strawberry-milk)_35%,var(--surface-raised))]",
        className,
      )}
      {...props}
    />
  );
}
