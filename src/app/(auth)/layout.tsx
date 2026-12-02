import type { Metadata } from "next";
import Link from "next/link";
import { Marque } from "@/components/brand/marque";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function LayoutAcces({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-10 px-4 pt-8 pb-12">
      <Link
        href="/"
        aria-label="Sweet Link, accueil"
        className="inline-flex min-h-11 items-center self-center"
      >
        <Marque version="principal" className="h-16" />
      </Link>
      <div className="flex flex-col gap-6">{children}</div>
    </main>
  );
}
