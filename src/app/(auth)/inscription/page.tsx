import type { Metadata } from "next";
import Link from "next/link";
import { FormulaireInscription } from "@/features/auth/formulaires";

export const metadata: Metadata = { title: "Créer mon compte · Sweet Link" };

export default function PageInscription() {
  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Créer votre compte</h1>
        <p className="text-text-muted">
          Étape 1 sur 5. Vous configurerez ensuite votre boulangerie, votre catalogue et vos horaires.
        </p>
      </header>
      <FormulaireInscription />
      <p className="text-sm text-text-muted">
        Déjà inscrit ?{" "}
        <Link href="/connexion" className="font-medium text-heading underline underline-offset-4">
          Se connecter
        </Link>
      </p>
    </>
  );
}
