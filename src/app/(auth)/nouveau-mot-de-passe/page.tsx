import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { FormulaireNouveauMotDePasse } from "@/features/auth/formulaires";
import { lireUtilisateur } from "@/features/auth/session";

export const metadata: Metadata = { title: "Nouveau mot de passe · Sweet Link" };

export default function PageNouveauMotDePasse() {
  return (
    <>
      <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Nouveau mot de passe</h1>
      <Suspense fallback={<div className="min-h-64" />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  const utilisateur = await lireUtilisateur();
  if (!utilisateur) {
    return (
      <Alert ton="avertissement">
        Ce lien a expiré.{" "}
        <Link href="/mot-de-passe-oublie" className="font-medium underline underline-offset-4">
          Demandez-en un nouveau
        </Link>
        .
      </Alert>
    );
  }
  return <FormulaireNouveauMotDePasse />;
}
