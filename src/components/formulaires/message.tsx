import { Alert } from "@/components/ui/alert";
import type { EtatFormulaire } from "@/lib/formulaire";

export function MessageFormulaire({ etat }: { etat: EtatFormulaire }) {
  if (!etat.message || etat.statut === "inactif") return null;
  return (
    <Alert ton={etat.statut} aria-live="polite">
      {etat.message}
    </Alert>
  );
}
