import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const matieres = {
  papier: "sl-carte",
  encart: "sl-encart",
} as const;

export function Card({
  className,
  matiere = "papier",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  matiere?: keyof typeof matieres;
}) {
  return (
    <div className={cn(matieres[matiere], "p-5", className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("font-display text-[1.75rem] leading-tight text-heading", className)} {...props} />;
}

export function CardText({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-text-muted", className)} {...props} />;
}
