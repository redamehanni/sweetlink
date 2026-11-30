import type { HTMLAttributes } from "react";
import { Ruban } from "@/components/ui/ruban";
import { cn } from "@/lib/cn";

const matieres = {
  papier: "sl-carte",
  grille: "sl-carte sl-papier-grille",
  encart: "sl-encart",
  kraft: "sl-carte sl-papier-kraft border-transparent",
} as const;

export function Card({
  className,
  matiere = "papier",
  ruban,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  matiere?: keyof typeof matieres;
  ruban?: "haut-gauche" | "haut-droite" | "haut-centre";
}) {
  return (
    <div className={cn(matieres[matiere], "p-5", className)} {...props}>
      {ruban ? <Ruban position={ruban} /> : null}
      {children}
    </div>
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("font-display text-[1.6rem] font-bold leading-tight text-heading", className)} {...props} />;
}

export function CardText({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-text-muted", className)} {...props} />;
}
