import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { FormulaireConnexion } from "@/features/auth/formulaires";
import { cheminInterne } from "@/features/auth/session";

export const metadata: Metadata = { title: "Connexion · Sweet Link" };

export default function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  return (
    <>
      <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Connexion</h1>
      <Suspense fallback={<div className="min-h-96" />}>
        <Formulaire parametres={searchParams} />
      </Suspense>
      <p className="text-sm text-text-muted">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="font-medium text-heading underline underline-offset-4">
          Créer un compte
        </Link>
      </p>
    </>
  );
}

async function Formulaire({ parametres }: { parametres: PageProps<"/connexion">["searchParams"] }) {
  const { suite, lien } = await parametres;
  const cheminSuite = cheminInterne(suite, "");

  return (
    <>
      {lien === "invalide" ? (
        <Alert ton="avertissement">
          Ce lien n’est plus valable ou a déjà servi. Connectez-vous, ou demandez un nouveau lien.
        </Alert>
      ) : null}
      <FormulaireConnexion suite={cheminSuite || undefined} />
    </>
  );
}
