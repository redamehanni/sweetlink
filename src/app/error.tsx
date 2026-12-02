"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { messagePublic } from "@/lib/errors";

export default function Erreur({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-5 px-4 py-12">
      <p className="sl-surtitre">Erreur</p>
      <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">
        Quelque chose s’est interrompu
      </h1>
      <Alert ton="erreur">{messagePublic(error)}</Alert>
      <Button onClick={reset} className="self-start">
        Réessayer
      </Button>
    </main>
  );
}
