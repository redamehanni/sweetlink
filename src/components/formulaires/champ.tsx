import { CircleAlert } from "lucide-react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { Input, Label } from "@/components/ui/input";

type Proprietes = InputHTMLAttributes<HTMLInputElement> & {
  nom: string;
  libelle: string;
  erreur?: string;
  aide?: ReactNode;
};

export function Champ({ nom, libelle, erreur, aide, id, ...props }: Proprietes) {
  const identifiant = id ?? `champ-${nom}`;
  const description = [aide ? `${identifiant}-aide` : null, erreur ? `${identifiant}-erreur` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={identifiant}>{libelle}</Label>
      <Input
        id={identifiant}
        name={nom}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={description || undefined}
        {...props}
      />
      {aide ? (
        <p id={`${identifiant}-aide`} className="text-sm text-text-muted">
          {aide}
        </p>
      ) : null}
      {erreur ? (
        <p id={`${identifiant}-erreur`} className="flex items-start gap-1.5 text-sm font-medium text-danger-text">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {erreur}
        </p>
      ) : null}
    </div>
  );
}
