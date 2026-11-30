"use client";

import { Note } from "@/components/brand/note";
import { Sticker } from "@/components/brand/sticker";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Ruban } from "@/components/ui/ruban";
import { messagePublic } from "@/lib/errors";

export default function Erreur({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-4 py-12">
      <div className="sl-carte sl-coupe-main relative flex flex-col gap-4 px-5 pt-9 pb-6">
        <Ruban position="haut-centre" className="w-20" />
        <Sticker
          decoration="fouet"
          taille={56}
          inclinaison={-14}
          className="absolute -top-6 -right-2"
        />
        <h1 className="font-display text-3xl leading-tight text-heading">
          Quelque chose s’est interrompu
        </h1>
        <Note className="text-xl text-rose-encre">
          un petit accroc en cuisine
        </Note>
        <Alert ton="erreur">{messagePublic(error)}</Alert>
        <Button onClick={reset}>Réessayer</Button>
      </div>
    </main>
  );
}
