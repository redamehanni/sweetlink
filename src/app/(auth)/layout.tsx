import type { Metadata } from "next";
import Link from "next/link";
import { CroissantTrait } from "@/components/brand/scrap";
import { Marque } from "@/components/brand/marque";
import { Ruban } from "@/components/ui/ruban";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function LayoutAcces({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-7 px-4 pt-8 pb-10">
      <Link
        href="/"
        aria-label="Sweet Link, accueil"
        className="self-center rounded-button"
      >
        <Marque />
      </Link>
      <div className="sl-carte sl-coupe-main relative flex flex-col gap-5 px-5 pt-9 pb-6">
        <Ruban position="haut-centre" className="w-20" />
        {children}
      </div>
      <CroissantTrait className="h-8 w-16 self-center text-brun-cafe opacity-50" />
    </main>
  );
}
