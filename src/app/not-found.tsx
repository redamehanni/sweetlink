import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function PageIntrouvable() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-5 px-4 py-12">
      <p className="sl-surtitre">Erreur 404</p>
      <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">
        Page introuvable
      </h1>
      <p className="text-text-muted">
        Le lien est peut-être incomplet, ou la page n’existe plus.
      </p>
      <Button asChild variante="secondaire" className="self-start">
        <Link href="/">Retour à l’accueil</Link>
      </Button>
    </main>
  );
}
