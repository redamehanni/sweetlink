import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Marque } from "@/components/brand/marque";
import { Button } from "@/components/ui/button";
import photoComptoir from "../../public/photos/accueil-comptoir.webp";

export const metadata: Metadata = {
  title: "Sweet Link · La commande en ligne des boulangeries de quartier",
};

const ETAPES = [
  {
    titre: "Votre carte en ligne",
    texte: "Votre boulangerie, vos produits, vos horaires de retrait. Quelques étapes, sans compétence technique.",
  },
  {
    titre: "Un lien dans votre bio",
    texte: "Vos clients ouvrent la boutique depuis Instagram, choisissent un créneau et commandent sans créer de compte.",
  },
  {
    titre: "Ils passent prendre",
    texte: "Les commandes arrivent dans votre espace, prêtes à préparer. Le paiement se fait au comptoir, au retrait.",
  },
];

const ATOUTS = [
  { titre: "Créneaux de retrait", texte: "Vous fixez les plages et le nombre de commandes par créneau." },
  { titre: "Offres et stories", texte: "Une offre du week-end, une story prête à publier, un lien à partager." },
  { titre: "Commandes du jour", texte: "Une file claire : à confirmer, en préparation, prêtes, retirées." },
  { titre: "Pensé pour le téléphone", texte: "Tout se fait depuis votre mobile, entre deux fournées." },
];

export default function PageAccueil() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 pt-3 sm:px-6">
        <Link href="/" aria-label="Sweet Link, accueil" className="inline-flex min-h-11 items-center">
          <Marque className="-ml-1 h-11" />
        </Link>
        <Link
          href="/connexion"
          className="-mr-2 inline-flex min-h-11 items-center px-2 text-sm text-heading underline-offset-4 hover:underline"
        >
          Se connecter
        </Link>
      </header>

      <main className="flex flex-1 flex-col">
        <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-12 pb-10 sm:px-6 sm:pt-20">
          <p className="sl-surtitre">Boulangeries et pâtisseries de quartier</p>
          <h1 className="max-w-4xl text-[length:var(--text-display)] leading-[0.98] text-heading">
            Vos clients commandent depuis Instagram. <em className="text-accent">Vous préparez.</em>
          </h1>
          <p className="max-w-xl text-[1.05rem] leading-relaxed text-text-muted">
            Sweet Link met votre carte en ligne, vos créneaux de retrait et vos commandes du jour au même endroit. Vos
            clients passent prendre et paient en boutique.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild taille="lg">
              <Link href="/inscription">Ouvrir ma boutique</Link>
            </Button>
            <Button asChild taille="lg" variante="secondaire">
              <Link href="/connexion">J’ai déjà un compte</Link>
            </Button>
          </div>
        </section>

        <div className="mx-auto w-full max-w-6xl sm:px-6">
          <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/8] sm:rounded-card">
            <Image
              src={photoComptoir}
              alt="Comptoir d’une boulangerie artisanale : baguettes et pains au levain en panière, croissants sur un linge."
              fill
              priority
              placeholder="blur"
              sizes="(min-width: 1152px) 1104px, 100vw"
              className="object-cover"
            />
          </div>
        </div>

        <section aria-labelledby="titre-etapes" className="mx-auto w-full max-w-6xl px-4 pt-20 pb-6 sm:px-6">
          <p className="sl-surtitre">Comment ça marche</p>
          <h2 id="titre-etapes" className="mt-3 max-w-2xl text-[length:var(--text-h1)] leading-[1.02] text-heading">
            Trois étapes, du four au comptoir.
          </h2>
          <ol className="mt-10 grid border-t border-border md:grid-cols-3 md:border-t-0">
            {ETAPES.map((etape, index) => (
              <li
                key={etape.titre}
                className="flex flex-col gap-3 border-b border-border py-7 md:border-t md:border-b-0 md:py-8 md:pr-10"
              >
                <span className="font-display text-2xl text-text-muted tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="text-[length:var(--text-h3)] text-heading">{etape.titre}</h3>
                <p className="max-w-sm leading-relaxed text-text-muted">{etape.texte}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="titre-atouts" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-10 md:grid-cols-[1fr_1.4fr]">
            <div className="flex flex-col gap-3">
              <p className="sl-surtitre">Au quotidien</p>
              <h2 id="titre-atouts" className="text-[length:var(--text-h1)] leading-[1.02] text-heading">
                Fait pour le rythme d’une boulangerie.
              </h2>
            </div>
            <dl className="grid gap-x-10 sm:grid-cols-2">
              {ATOUTS.map((atout) => (
                <div key={atout.titre} className="flex flex-col gap-1.5 border-t border-border py-5">
                  <dt className="font-medium text-heading">{atout.titre}</dt>
                  <dd className="text-[0.95rem] leading-relaxed text-text-muted">{atout.texte}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="bg-encre text-ivoire">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-16 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-24">
            <div className="flex flex-col items-start gap-6">
              <h2 className="max-w-3xl text-[length:var(--text-h1)] leading-[1.02] text-ivoire">
                Votre boutique en ligne, à votre nom, dès cette semaine.
              </h2>
              <Button asChild taille="lg" className="bg-ivoire text-encre hover:bg-lin">
                <Link href="/inscription">Ouvrir ma boutique</Link>
              </Button>
            </div>
            <Marque version="macaron" alt="" className="h-32 self-start sm:h-48 sm:self-center" />
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-3 px-4 py-8 text-sm text-text-muted sm:px-6">
        <Marque className="h-8" />
        <span>La commande en ligne des boulangeries de quartier.</span>
      </footer>
    </div>
  );
}
