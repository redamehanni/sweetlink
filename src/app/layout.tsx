import type { Metadata, Viewport } from "next";
import { variablesDePolices } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sweet Link",
  description: "La commande en ligne des boulangeries et pâtisseries de quartier.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fce0c5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${variablesDePolices} h-full`}>
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
