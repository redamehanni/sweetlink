import type { Metadata } from "next";
import { VitrineSocle } from "@/components/socle/vitrine";

export const metadata: Metadata = {
  title: "Recette visuelle",
  robots: { index: false, follow: false },
};

export default function PageFondations() {
  return <VitrineSocle />;
}
