"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Ruban } from "@/components/ui/ruban";

export function Dialog({
  titre,
  description,
  declencheur,
  children,
}: {
  titre: string;
  description?: string;
  declencheur: ReactNode;
  children: ReactNode;
}) {
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>{declencheur}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-[rgb(74_50_41/0.35)] backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="sl-carte fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-6 shadow-pop">
          <Ruban position="haut-centre" />
          <DialogPrimitive.Close asChild>
            <Button variante="fantome" taille="icone" aria-label="Fermer" className="absolute top-2 right-2 text-text-muted">
              <X className="size-5" />
            </Button>
          </DialogPrimitive.Close>
          <DialogPrimitive.Title className="pr-10 font-display text-3xl font-bold text-heading">{titre}</DialogPrimitive.Title>
          {description ? (
            <DialogPrimitive.Description className="mt-2 text-text-muted">{description}</DialogPrimitive.Description>
          ) : null}
          <div className="mt-4">{children}</div>
          <DialogPrimitive.Close asChild>
            <Button variante="secondaire" className="mt-6">
              Fermer
            </Button>
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
