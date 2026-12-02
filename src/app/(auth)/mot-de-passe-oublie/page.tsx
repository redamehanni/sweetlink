import type { Metadata } from "next";
import { FormulaireMotDePasseOublie } from "@/features/auth/formulaires";

export const metadata: Metadata = { title: "Mot de passe oublié · Sweet Link" };

export default function PageMotDePasseOublie() {
  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Mot de passe oublié</h1>
        <p className="text-text-muted">Indiquez votre email : nous vous enverrons un lien pour en choisir un nouveau.</p>
      </header>
      <FormulaireMotDePasseOublie />
    </>
  );
}
