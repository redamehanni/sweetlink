import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
 * Accessoires Scrap Cooking : dessins à l'encre et papeterie.
 * Tous décoratifs (aria-hidden, aucun clic) sauf Bandeau et Ticket qui portent du contenu.
 */

/** Croissant dessiné au trait, pour le pied des tickets. */
export function CroissantTrait({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 64"
      aria-hidden
      focusable="false"
      className={cn("pointer-events-none", className)}
      fill="none"
    >
      <g
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M8 46c3-17 18-33 40-37 6-1 18-1 24 0 22 4 37 20 40 37-6-5-14-8-21-8-8-1-15 3-31 3s-23-4-31-3c-7 0-15 3-21 8z" />
        <path d="M8 46c-2 4 0 8 5 8 4 0 8-3 11-7" />
        <path d="M112 46c2 4 0 8-5 8-4 0-8-3-11-7" />
        <path d="M33 15c4 7 6 15 6 25" />
        <path d="M48 10c3 9 4 19 3 30" />
        <path d="M72 10c-3 9-4 19-3 30" />
        <path d="M87 15c-4 7-6 15-6 25" />
        <path d="M22 26c4 3 7 8 8 13" opacity=".7" />
        <path d="M98 26c-4 3-7 8-8 13" opacity=".7" />
      </g>
    </svg>
  );
}

/** Petit cœur au trait, légèrement tremblé. */
export function CoeurTrait({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 30"
      aria-hidden
      focusable="false"
      className={cn("pointer-events-none", className)}
      fill="none"
    >
      <path
        d="M16.2 26.5c-4.8-3.2-11.6-8-12-14.1-.3-4.2 2.6-7.4 6.2-7.4 2.6 0 4.5 1.6 5.6 3.9 1.1-2.4 3.2-4 5.8-3.9 3.7.1 6.4 3.3 6 7.6-.6 6-7.1 10.7-11.6 13.9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Trombone métallique posé sur un bord. */
export function Trombone({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 22 52"
      aria-hidden
      focusable="false"
      className={cn("pointer-events-none", className)}
      fill="none"
    >
      <path
        d="M7 14v26a5 5 0 0 0 10 0V9a7 7 0 0 0-14 0v29"
        stroke="#9C8E84"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M7 14v26a5 5 0 0 0 10 0V9"
        stroke="#FFFCF7"
        strokeWidth=".8"
        strokeLinecap="round"
        opacity=".7"
      />
    </svg>
  );
}

/** Titre de section posé sur une bande de papier déchiré. */
export function Bandeau({
  children,
  matiere = "ivoire",
  className,
}: {
  children: ReactNode;
  matiere?: "ivoire" | "kraft";
  className?: string;
}) {
  return (
    <span className={cn("sl-bandeau", className)} data-matiere={matiere}>
      <span>{children}</span>
    </span>
  );
}

/** Tampon encré rose ancien, de travers. Le texte est doublé ailleurs pour les lecteurs d'écran. */
export function Tampon({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "sl-tampon-encre pointer-events-none select-none",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Ticket de caisse ancien : bords dentelés, papier vieilli, police d'imprimerie. */
export function Ticket({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("sl-ticket-ombre", className)}>
      <div className="sl-ticket">{children}</div>
    </div>
  );
}

export function TicketSeparateur({ className }: { className?: string }) {
  return <hr className={cn("sl-ticket-sep my-3", className)} />;
}
