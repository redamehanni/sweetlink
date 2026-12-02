import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const variantes = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium tracking-[0.01em] transition-[background-color,border-color,color,opacity] duration-200 select-none disabled:pointer-events-none disabled:opacity-40 aria-busy:cursor-progress focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
  {
    variants: {
      variante: {
        primaire: "bg-primary text-primary-fg hover:bg-primary-hover",
        secondaire: "border border-heading/80 bg-transparent text-heading hover:bg-heading hover:text-surface",
        doux: "bg-secondary text-secondary-fg hover:bg-[color-mix(in_srgb,var(--secondary)_80%,var(--heading))]",
        fantome: "bg-transparent text-current underline-offset-4 hover:underline",
        danger: "bg-danger text-danger-fg hover:opacity-90",
      },
      taille: {
        sm: "min-h-11 px-4 text-sm",
        md: "min-h-12 px-5 text-[0.95rem]",
        lg: "min-h-13 px-7 text-base",
        icone: "size-11 p-0 text-lg",
      },
    },
    defaultVariants: {
      variante: "primaire",
      taille: "md",
    },
  },
);

type Proprietes = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof variantes> & {
    asChild?: boolean;
    enCours?: boolean;
  };

export function Button({
  className,
  variante,
  taille,
  asChild = false,
  enCours = false,
  type = "button",
  disabled,
  children,
  ...props
}: Proprietes) {
  const classes = cn(variantes({ variante, taille }), "sl-btn rounded-button", className);
  if (asChild) {
    return (
      <Slot data-variante={variante ?? "primaire"} className={classes} {...props}>
        {children}
      </Slot>
    );
  }
  return (
    <button
      type={type}
      data-variante={variante ?? "primaire"}
      className={classes}
      disabled={disabled || enCours}
      aria-busy={enCours || undefined}
      {...props}
    >
      {enCours ? <span aria-hidden className="sl-spinner" /> : null}
      {children}
    </button>
  );
}
