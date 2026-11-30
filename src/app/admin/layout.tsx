import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Administration Sweet Link",
};

export default function LayoutAdmin({ children }: { children: ReactNode }) {
  return children;
}
