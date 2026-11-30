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
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-4 pt-5 pb-10">
      <header className="flex items-center justify-between gap-4">
        <Marque taille="sm" />
        <form action={deconnecter}>
          <Button
            type="submit"
            variante="fantome"
            taille="sm"
            className="px-3 text-heading"
          >
            <LogOut aria-hidden className="size-4" />
            Se déconnecter
          </Button>
        </form>
      </header>
      {children}
    </main>
  );
}
