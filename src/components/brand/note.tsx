import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Annotation manuscrite (Caveat). Purement décorative : jamais de prix,
 * d'horaire ni d'information de commande dans une note.
 */
export function Note({
  children,
  fleche,
  className,
}: {
  children: ReactNode;
  fleche?: "gauche" | "droite" | "bas";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "sl-note pointer-events-none inline-flex items-end gap-1 select-none",
        className,
      )}
    >
      {fleche === "gauche" ? <Fleche className="-scale-x-100" /> : null}
      <span>{children}</span>
      {fleche === "droite" ? <Fleche /> : null}
      {fleche === "bas" ? <Fleche className="rotate-60" /> : null}
    </span>
  );
}

function Fleche({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 24"
      width="34"
      height="20"
      fill="none"
      className={cn("shrink-0", className)}
    >
      <path
        d="M2 18c10-12 22-14 32-8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M29 4l6 6-8 3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
