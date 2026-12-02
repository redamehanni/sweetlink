import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Récapitulatif de commande : carte blanche, lignes séparées par des filets. */
export function Recu({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("sl-carte bg-surface-raised px-4 py-5 sm:px-6", className)}>{children}</div>;
}

export function RecuSeparateur({ className }: { className?: string }) {
  return <hr className={cn("sl-filet my-4", className)} />;
}
