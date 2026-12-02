import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Marque } from "@/components/brand/marque";
import { Button } from "@/components/ui/button";
import { deconnecter } from "@/features/auth/actions";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Configuration de la boutique",
};

export default function LayoutOnboarding({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-8 px-4 pt-4 pb-12">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-2">
        <Marque className="-ml-1 h-10" />
        <form action={deconnecter}>
          <Button
            type="submit"
            variante="fantome"
            taille="sm"
            className="-mr-3 px-3 text-text-muted"
          >
            <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
            Se déconnecter
          </Button>
        </form>
      </header>
      {children}
    </main>
  );
}
