import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** Tableau de gestion : lignes séparées par un filet, en-têtes discrets, défilement horizontal sur mobile. */
export function Tableau({ className, ...props }: HTMLAttributes<HTMLTableElement>) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className={cn("w-full border-collapse text-left text-[0.95rem]", className)} {...props} />
    </div>
  );
}

export function TableauEntete({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn("border-b border-border px-3 pb-2 text-[0.7rem] font-semibold tracking-[0.14em] text-text-muted uppercase", className)}
      {...props}
    />
  );
}

export function TableauLigne({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn("group border-b border-border", className)} {...props} />;
}

export function TableauCellule({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("px-3 py-3 align-middle group-hover:bg-surface", className)} {...props} />;
}
