import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const variantes = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-bold tracking-[0.01em] transition-[background-color,box-shadow,translate,color,filter] duration-200 select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none aria-busy:cursor-progress focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
  {
    variants: {
      variante: {
        primaire:
          "bg-primary bg-[image:var(--sl-tex-ivoire)] bg-[length:480px] bg-blend-multiply text-primary-fg shadow-[inset_0_-2px_0_color-mix(in_srgb,var(--heading)_16%,transparent),0_2px_0_color-mix(in_srgb,var(--heading)_18%,transparent)] hover:bg-primary-hover active:shadow-[inset_0_1px_2px_color-mix(in_srgb,var(--heading)_22%,transparent)]",
        secondaire:
          "border-[1.5px] border-border bg-surface-raised bg-[image:var(--sl-tex-ivoire)] bg-[length:480px] bg-blend-multiply text-heading hover:border-heading/60 hover:bg-bg-muted",
        doux: "bg-secondary text-secondary-fg hover:brightness-[0.96]",
        fantome: "bg-transparent text-current hover:bg-[color-mix(in_srgb,currentColor_9%,transparent)]",
        danger: "bg-danger text-danger-fg hover:brightness-[0.94]",
      },
      taille: {
        sm: "min-h-11 px-4 text-sm",
        md: "min-h-11 px-5 text-[0.95rem]",
        lg: "min-h-12 px-6 text-base",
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
