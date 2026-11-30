"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function BoutonEnvoi({
  enCours,
  desactive,
  children,
  libelleEnCours = "Envoi…",
}: {
  enCours: boolean;
  desactive?: boolean;
  children: ReactNode;
  libelleEnCours?: string;
}) {
  return (
    <Button type="submit" taille="lg" enCours={enCours} disabled={desactive}>
      {enCours ? libelleEnCours : children}
    </Button>
  );
}
