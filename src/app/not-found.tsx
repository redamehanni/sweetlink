import Link from "next/link";
import { Note } from "@/components/brand/note";
import { Sticker } from "@/components/brand/sticker";
import { Button } from "@/components/ui/button";
import { Ruban } from "@/components/ui/ruban";

export default function PageIntrouvable() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-4 py-12">
      <div className="sl-carte sl-coupe-main relative flex flex-col items-start gap-4 px-5 pt-9 pb-6">
        <Ruban position="haut-centre" className="w-20" />
        <Sticker
          objet="sac_kraft"
          taille={64}
          inclinaison={10}
          className="absolute -top-7 -right-2"
        />
        <h1 className="font-display text-3xl leading-tight text-heading">
          Page introuvable
        </h1>
        <Note className="text-xl text-rose-encre">
          cette recette n’est pas dans le carnet
        </Note>
        <p className="text-text-muted">
          Le lien est peut-être incomplet, ou la page n’existe plus.
        </p>
        <Button asChild variante="secondaire">
          <Link href="/">Retour à l’accueil</Link>
        </Button>
      </div>
    </main>
  );
}
