import type { Metadata, Viewport } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  ChartColumn,
  Check,
  ChevronRight,
  CirclePlay,
  Gem,
  Heart,
  Images,
  Leaf,
  Link2,
  Plus,
  Recycle,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Carrousel } from "@/components/accueil/carrousel";
import { EnTeteAccueil } from "@/components/accueil/en-tete";
import { GroupeSelection } from "@/components/accueil/groupe-selection";
import { Revelations } from "@/components/accueil/revelations";
import { GlypheInstagram, SceneHero } from "@/components/accueil/scene-hero";
import { Marque } from "@/components/brand/marque";
import exclusivite from "../../public/accueil/exclusivite.webp";
import fidelite from "../../public/accueil/fidelite.webp";
import sacKraft from "../../public/accueil/sac-kraft.webp";
import tartelette from "../../public/accueil/tartelette.webp";
import "./accueil.css";

export const metadata: Metadata = {
  title: "Sweet Link · Transformez votre Instagram en comptoir de vente",
  description:
    "La boutique en ligne des boulangeries et pâtisseries : vos clients commandent depuis le lien de votre bio Instagram et paient au retrait.",
};

export const viewport: Viewport = {
  themeColor: "#fff8f0",
};

type Variables = CSSProperties & Record<`--acc-${string}`, string | number>;

const PARCOURS: { icone: LucideIcon; ligne: string; suite: string }[] = [
  { icone: Smartphone, ligne: "Vous publiez", suite: "sur Instagram" },
  {
    icone: Link2,
    ligne: "Vos clients cliquent",
    suite: "sur votre Sweet Link",
  },
  {
    icone: ShoppingBasket,
    ligne: "Ils commandent",
    suite: "en quelques secondes",
  },
  {
    icone: Store,
    ligne: "Et viennent récupérer",
    suite: "leurs produits en boutique",
  },
];

type CarteMarketing = {
  id: string;
  ton: "creme" | "rose" | "vert" | "lilas";
  couleurIcone: string;
  icone: LucideIcon;
  titre: string;
  texte: string;
  image: StaticImageData;
  mention?: string;
  promo?: { valeur: string; detail: string };
  inclinaison: string;
};

const CARTES: CarteMarketing[] = [
  {
    id: "carte-premiers-servis",
    ton: "creme",
    couleurIcone: "text-[#a8662f]",
    icone: Gem,
    titre: "Premiers servis",
    texte: "Un prix réservé aux premières commandes, pour créer l’événement.",
    image: exclusivite,
    mention: "Exclusivité",
    inclinaison: "-0.8deg",
  },
  {
    id: "carte-offre-flash",
    ton: "rose",
    couleurIcone: "text-framboise-profonde",
    icone: Zap,
    titre: "Offre flash",
    texte: "Un prix doux le temps d’un créneau creux.",
    image: tartelette,
    promo: { valeur: "−20 %", detail: "Jusqu’à 16 h" },
    inclinaison: "0.6deg",
  },
  {
    id: "carte-anti-gaspillage",
    ton: "vert",
    couleurIcone: "text-[#4f7a43]",
    icone: Recycle,
    titre: "Anti-gaspillage",
    texte: "Valorisez vos invendus du jour et évitez le gaspillage.",
    image: sacKraft,
    inclinaison: "-0.6deg",
  },
  {
    id: "carte-fidelite",
    ton: "lilas",
    couleurIcone: "text-[#b0447d]",
    icone: Heart,
    titre: "Fidélité",
    texte: "Récompensez vos clients les plus fidèles.",
    image: fidelite,
    mention: "Bientôt",
    inclinaison: "0.8deg",
  },
];

const BENEFICES: { icone: LucideIcon; ligne: string; suite: string }[] = [
  { icone: Users, ligne: "+ de commandes", suite: "via Instagram" },
  { icone: ChartColumn, ligne: "Un panier moyen", suite: "plus élevé" },
  { icone: Leaf, ligne: "Moins de gaspillage", suite: "plus de valeur" },
  { icone: Star, ligne: "Une relation client", suite: "renforcée" },
];

const FONCTIONNALITES: {
  id: string;
  icone: LucideIcon;
  titre: string;
  texte: string;
}[] = [
  {
    id: "fonctionnalite-boutique",
    icone: Store,
    titre: "Une boutique à votre image",
    texte:
      "Votre logo, votre couverture, votre catalogue en photos ou en illustrations. Vos clients reconnaissent votre maison.",
  },
  {
    id: "fonctionnalite-creneaux",
    icone: CalendarClock,
    titre: "Des créneaux maîtrisés",
    texte: "Vous fixez les plages de retrait et le nombre de commandes par créneau. Le comptoir reste fluide.",
  },
  {
    id: "fonctionnalite-commandes",
    icone: BellRing,
    titre: "Les commandes du jour",
    texte:
      "Une file claire : à confirmer, en préparation, prêtes, retirées. Une alerte sonore signale chaque nouvelle commande.",
  },
  {
    id: "fonctionnalite-stories",
    icone: Images,
    titre: "Des stories prêtes à publier",
    texte: "Chaque offre a son visuel au format story, avec vos produits, vos prix et le lien de commande.",
  },
];

const INCLUS = [
  "Votre boutique en ligne et votre catalogue",
  "Créneaux de retrait et suivi des commandes",
  "Offres et stories Instagram",
  "Paiement au retrait, en boutique",
];

const QUESTIONS = [
  {
    question: "Mes clients doivent-ils créer un compte ?",
    reponse:
      "Non. Ils choisissent leurs produits et un créneau de retrait, laissent leurs coordonnées, et reçoivent un lien pour suivre leur commande.",
  },
  {
    question: "Comment se passe le paiement ?",
    reponse: "Vos clients paient au retrait, en boutique, comme d’habitude. Aucun paiement en ligne n’est demandé.",
  },
  {
    question: "Comment mes clients trouvent-ils ma boutique ?",
    reponse:
      "Ajoutez votre lien Sweet Link dans la bio de votre compte Instagram et partagez-le en story. Chaque offre a aussi son propre lien.",
  },
  {
    question: "Que faut-il pour s’inscrire ?",
    reponse:
      "Un email, un numéro de mobile et le SIRET de votre entreprise, vérifié auprès du répertoire Sirene. Vous renseignez ensuite votre boulangerie, votre catalogue et vos horaires.",
  },
  {
    question: "Combien coûte Sweet Link ?",
    reponse:
      "30 jours d’essai gratuit, sans carte bancaire. Ensuite, 5,99 € HT par mois et 2 % sur les commandes passées via Sweet Link.",
  },
];

const PIED_DE_PAGE = [
  {
    titre: "Produit",
    liens: [
      { libelle: "Fonctionnalités", href: "#fonctionnalites" },
      { libelle: "Cartes marketing", href: "#cartes-marketing" },
      { libelle: "Tarifs", href: "#tarifs" },
    ],
  },
  {
    titre: "Ressources",
    liens: [
      { libelle: "Comment ça marche", href: "#demo" },
      { libelle: "Questions fréquentes", href: "#questions" },
      { libelle: "À propos", href: "#a-propos" },
    ],
  },
  {
    titre: "Compte",
    liens: [
      { libelle: "Se connecter", href: "/connexion" },
      { libelle: "Essayer gratuitement", href: "/inscription" },
    ],
  },
];

function Etiquette({ icone, children }: { icone: ReactNode; children: ReactNode }) {
  return (
    <span className="sl-acc-etiquette">
      <span className="sl-acc-pastille size-7 bg-white">{icone}</span>
      {children}
    </span>
  );
}

function TitreSection({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="sl-acc-titre text-[clamp(1.95rem,1.25rem+1.9vw,2.6rem)]">
      {children}
    </h2>
  );
}

function TraitEclat() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="sl-acc-trait ml-[0.04em] inline-block size-[0.42em] -translate-y-[0.55em] align-baseline"
      fill="none"
      stroke="#d77f91"
      strokeWidth={2.4}
      strokeLinecap="round"
    >
      <path d="M4 20 L 9 13" pathLength={1} />
      <path d="M12 21 L 13 12" pathLength={1} />
      <path d="M17 22 L 21 15" pathLength={1} />
    </svg>
  );
}

const CLASSES_LIEN_PIED =
  "sl-acc-focus inline-flex min-h-11 items-center self-start rounded-md text-chocolat underline-offset-4 hover:underline";

export default function PageAccueil() {
  return (
    <div className="sl-acc flex min-h-dvh flex-col">
      <EnTeteAccueil />

      <main className="flex flex-1 flex-col">
        <section aria-labelledby="titre-accueil" className="relative">
          <div aria-hidden className="sl-acc-volume sl-acc-derive top-[-14rem] left-[-16rem] size-[34rem] opacity-50" />
          <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 pt-10 sm:px-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.18fr)] lg:items-center lg:gap-2 lg:pt-12">
            <div className="sl-acc-entree relative z-10 flex flex-col items-start gap-6 lg:py-10">
              <span style={{ "--acc-rang": 0 } as Variables}>
                <Etiquette icone={<GlypheInstagram className="size-5" />}>
                  L’extension Instagram des boulangeries &amp; pâtisseries
                </Etiquette>
              </span>
              <h1
                id="titre-accueil"
                style={{ "--acc-rang": 1 } as Variables}
                className="sl-acc-titre max-w-[11em] text-[clamp(2.3rem,1.2rem+4.4vw,3.6rem)] lg:text-[clamp(2.4rem,0.95rem+2.45vw,3.45rem)]"
              >
                Transformez votre{" "}
                <span className="whitespace-nowrap">
                  Instagram en
                  <TraitEclat />
                </span>{" "}
                <span className="sl-acc-surligne sm:whitespace-nowrap">comptoir de vente.</span>
              </h1>
              <p
                style={{ "--acc-rang": 2 } as Variables}
                className="max-w-[31rem] text-[1.02rem] leading-relaxed text-chocolat-doux"
              >
                Convertissez votre visibilité en commandes réelles grâce à une boutique pensée pour les artisans
                boulangers et pâtissiers. Vos clients commandent depuis le lien de votre bio et paient au retrait.
              </p>
              <div style={{ "--acc-rang": 3 } as Variables} className="flex flex-wrap items-center gap-3">
                <Link href="/inscription" className="sl-acc-bouton min-h-13 px-7 text-[1rem]">
                  Essayer gratuitement
                  <ArrowRight aria-hidden className="sl-acc-fleche size-[1.1rem]" strokeWidth={2} />
                </Link>
                <a href="#demo" className="sl-acc-bouton-doux min-h-13 px-6 text-[1rem]">
                  <CirclePlay aria-hidden className="size-5 text-framboise-profonde" strokeWidth={1.75} />
                  Voir la démo
                </a>
              </div>
              <ul
                style={{ "--acc-rang": 4 } as Variables}
                className="flex flex-wrap gap-x-6 gap-y-2 text-[0.86rem] text-chocolat-doux"
              >
                {["30 jours d’essai gratuit", "Sans carte bancaire", "Pensé pour les artisans"].map((argument) => (
                  <li key={argument} className="flex items-center gap-1.5">
                    <Check aria-hidden className="size-4 text-framboise-profonde" strokeWidth={2.2} />
                    {argument}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative -mx-4 overflow-hidden sm:-mx-6 lg:mx-0 lg:overflow-visible">
              <SceneHero className="-ml-[24%] w-[150%] sm:-ml-[10%] sm:w-[120%] lg:ml-[-4%] lg:w-[114%]" />
            </div>
          </div>
        </section>

        <section
          id="demo"
          aria-labelledby="titre-demo"
          className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 lg:-mt-6"
        >
          <h2 id="titre-demo" className="sr-only">
            Comment ça marche
          </h2>
          <div data-revele>
            <GroupeSelection
              demo
              defaut={1}
              className="grid gap-3 sm:grid-cols-2 lg:flex lg:items-center lg:gap-2"
              classeIndicateur="[--acc-selection-rayon:1.4rem] [--acc-selection-fond:linear-gradient(170deg,#fde6eb,#f8cfd9)] [--acc-selection-ombre:0_22px_40px_-22px_rgb(201_79_112/0.6),0_6px_12px_-8px_rgb(201_79_112/0.25)]"
            >
              {PARCOURS.map((etape, rang) => {
                const Icone = etape.icone;
                return (
                  <div key={etape.ligne} className="contents">
                    {rang > 0 ? (
                      <ChevronRight
                        aria-hidden
                        className="hidden size-5 shrink-0 text-framboise lg:block"
                        strokeWidth={1.75}
                      />
                    ) : null}
                    <div
                      data-selection
                      className="relative z-10 flex min-h-[5.5rem] flex-1 items-center gap-4 rounded-[1.4rem] border border-[#f2d5db]/80 bg-blanc-chaud/55 px-4 py-4 shadow-[0_16px_34px_-26px_rgb(201_79_112/0.5)] transition-[background-color,border-color] duration-500 data-[actif]:border-transparent data-[actif]:bg-transparent lg:px-5"
                    >
                      <span className="sl-acc-pastille size-12">
                        <Icone aria-hidden className="size-[1.35rem]" strokeWidth={1.5} />
                      </span>
                      <span className="text-[0.95rem] leading-snug text-chocolat">
                        <span className="font-semibold">{etape.ligne}</span>
                        <br />
                        {etape.suite}
                      </span>
                    </div>
                  </div>
                );
              })}
            </GroupeSelection>
          </div>
        </section>

        <section
          id="cartes-marketing"
          aria-labelledby="titre-cartes"
          className="relative mx-auto w-full max-w-7xl px-4 pt-24 pb-16 sm:px-6"
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,2fr)] lg:items-center lg:gap-10">
            <div data-revele className="flex flex-col items-start gap-5">
              <Etiquette icone={<Sparkles aria-hidden className="size-3.5" strokeWidth={1.8} />}>
                Votre boîte à outils commerciale
              </Etiquette>
              <TitreSection id="titre-cartes">
                Des cartes marketing pour <span className="sl-acc-surligne">booster vos ventes.</span>
              </TitreSection>
              <p className="max-w-md leading-relaxed text-chocolat-doux">
                Animez votre activité, créez des occasions d’achat et fidélisez vos clients avec des offres pensées pour
                votre métier. Chaque offre a son lien et sa story.
              </p>
            </div>
            <div data-revele style={{ "--acc-delai": "140ms" } as Variables} className="relative min-w-0">
              <div
                aria-hidden
                className="sl-acc-volume top-[8%] right-[-6%] h-[90%] w-[70%] rounded-[45%] opacity-60"
              />
              <Carrousel libelle="Cartes marketing">
                {CARTES.map((carte) => {
                  const Icone = carte.icone;
                  return (
                    <li
                      key={carte.id}
                      id={carte.id}
                      className="w-[15.25rem] shrink-0 sm:w-[16rem] xl:w-[calc((100%-3rem)/4)]"
                    >
                      <article
                        data-ton={carte.ton}
                        data-survol
                        style={
                          {
                            "--acc-inclinaison": carte.inclinaison,
                          } as Variables
                        }
                        className="sl-acc-carte flex h-[21rem] flex-col gap-2.5 overflow-hidden p-5 xl:h-[20rem] xl:p-4.5"
                      >
                        <h3 className="flex items-center gap-2.5">
                          <Icone aria-hidden className={`size-5 shrink-0 ${carte.couleurIcone}`} strokeWidth={1.7} />
                          <span className="sl-acc-titre text-[1.3rem] leading-tight">{carte.titre}</span>
                        </h3>
                        {carte.promo ? (
                          <p className="flex flex-col">
                            <span className="sl-acc-titre text-[2.5rem] leading-none text-framboise-encre">
                              {carte.promo.valeur}
                            </span>
                            <span className="text-[0.85rem] font-medium text-chocolat">{carte.promo.detail}</span>
                          </p>
                        ) : null}
                        <p className="max-w-[12.5rem] text-[0.88rem] leading-snug text-chocolat-doux">{carte.texte}</p>
                        {carte.mention ? (
                          <span className="mt-1 self-start rounded-full border border-framboise/70 bg-white/60 px-3 py-1 text-[0.75rem] font-semibold text-framboise-encre">
                            {carte.mention}
                          </span>
                        ) : null}
                        <div className="sl-acc-illustration sl-acc-melange pointer-events-none absolute right-[-4%] bottom-[-3%] w-[64%]">
                          <Image src={carte.image} alt="" sizes="180px" className="h-auto w-full" />
                        </div>
                      </article>
                    </li>
                  );
                })}
              </Carrousel>
            </div>
          </div>
        </section>

        <section aria-label="Ce que Sweet Link vous apporte" className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <ul
            data-revele
            className="grid grid-cols-2 gap-y-6 rounded-[2rem] border border-[#f2d8dc] bg-blanc-chaud/75 px-4 py-6 shadow-[0_24px_50px_-34px_rgb(201_79_112/0.45)] backdrop-blur-sm sm:px-6 lg:grid-cols-4 lg:divide-x lg:divide-[#f2d8dc] lg:py-7"
          >
            {BENEFICES.map((benefice) => {
              const Icone = benefice.icone;
              return (
                <li
                  key={benefice.ligne}
                  className="flex flex-col items-start gap-2 px-2 sm:flex-row sm:items-center sm:gap-3 lg:justify-center lg:px-6"
                >
                  <Icone aria-hidden className="size-7 shrink-0 text-framboise-profonde" strokeWidth={1.4} />
                  <span className="text-[0.9rem] leading-snug text-chocolat">
                    <span className="font-semibold">{benefice.ligne}</span>
                    <br />
                    <span className="text-chocolat-doux">{benefice.suite}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="fonctionnalites" aria-labelledby="titre-fonctionnalites" className="relative py-24">
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="sl-acc-volume top-[12%] right-[-7rem] hidden h-[26rem] w-[18rem] opacity-80 lg:block"
              data-forme="cannelee"
            />
            <div
              className="sl-acc-volume sl-acc-derive top-[38%] left-[-14rem] size-[24rem] opacity-60"
              data-forme="creme"
            />
          </div>
          <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 sm:px-6">
            <div data-revele className="flex max-w-2xl flex-col items-start gap-5">
              <Etiquette icone={<Store aria-hidden className="size-3.5" strokeWidth={1.8} />}>
                Fonctionnalités
              </Etiquette>
              <TitreSection id="titre-fonctionnalites">
                Tout votre comptoir, <span className="sl-acc-surligne">au même endroit.</span>
              </TitreSection>
              <p className="max-w-xl leading-relaxed text-chocolat-doux">
                La boutique, les créneaux, les commandes et les offres : Sweet Link s’occupe du parcours en ligne, vous
                gardez la main sur votre fournil.
              </p>
            </div>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FONCTIONNALITES.map((fonctionnalite, rang) => {
                const Icone = fonctionnalite.icone;
                return (
                  <li
                    key={fonctionnalite.id}
                    id={fonctionnalite.id}
                    data-revele
                    style={{ "--acc-delai": `${rang * 90}ms` } as Variables}
                  >
                    <article
                      data-survol
                      style={
                        {
                          "--acc-inclinaison": rang % 2 === 0 ? "-0.5deg" : "0.5deg",
                        } as Variables
                      }
                      className="sl-acc-carte flex h-full flex-col gap-4 p-6"
                    >
                      <span className="sl-acc-pastille sl-acc-illustration size-12">
                        <Icone aria-hidden className="size-[1.35rem]" strokeWidth={1.5} />
                      </span>
                      <h3 className="sl-acc-titre text-[1.3rem] leading-tight">{fonctionnalite.titre}</h3>
                      <p className="text-[0.92rem] leading-relaxed text-chocolat-doux">{fonctionnalite.texte}</p>
                    </article>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section
          id="tarifs"
          aria-labelledby="titre-tarifs"
          className="relative mx-auto w-full max-w-7xl px-4 pb-24 sm:px-6"
        >
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div data-revele className="flex flex-col items-start gap-5">
              <Etiquette icone={<Sparkles aria-hidden className="size-3.5" strokeWidth={1.8} />}>Tarifs</Etiquette>
              <TitreSection id="titre-tarifs">
                Un tarif simple, <span className="sl-acc-surligne">sans surprise.</span>
              </TitreSection>
              <p className="max-w-lg leading-relaxed text-chocolat-doux">
                Testez Sweet Link pendant 30 jours, sans carte bancaire. Ensuite, un abonnement léger et une petite
                commission, uniquement sur les commandes passées par votre boutique.
              </p>
              <ul className="flex flex-col gap-2.5">
                {INCLUS.map((element) => (
                  <li key={element} className="flex items-center gap-2.5 text-chocolat">
                    <span className="sl-acc-pastille size-6">
                      <Check aria-hidden className="size-3.5" strokeWidth={2.4} />
                    </span>
                    {element}
                  </li>
                ))}
              </ul>
            </div>

            <div
              data-revele
              style={{ "--acc-delai": "140ms" } as Variables}
              className="relative flex justify-center pt-6 pb-[13%]"
            >
              <div
                aria-hidden
                className="sl-acc-volume top-[-4%] left-1/2 size-[min(30rem,92%)] -translate-x-1/2 opacity-70"
              />
              <div aria-hidden className="sl-acc-socle bottom-0 left-1/2 w-[86%] max-w-[30rem] -translate-x-1/2" />
              <article
                data-survol
                style={{ "--acc-inclinaison": "-1deg" } as Variables}
                className="sl-acc-carte relative z-10 flex w-full max-w-[22rem] -rotate-1 flex-col gap-4 p-7"
              >
                <span className="self-start rounded-full bg-rose-clair px-3 py-1 text-[0.78rem] font-semibold text-framboise-encre">
                  Essai gratuit
                </span>
                <p className="sl-acc-titre text-[3.4rem] leading-none">30 jours</p>
                <p className="-mt-2 text-chocolat-doux">offerts, sans carte bancaire</p>
                <hr className="border-[#f2d8dc]" />
                <p className="flex flex-col gap-1">
                  <span className="text-[0.8rem] font-semibold tracking-[0.12em] text-chocolat-doux uppercase">
                    Ensuite
                  </span>
                  <span className="flex items-baseline gap-1.5">
                    <span className="sl-acc-titre text-[2.2rem] leading-none">5,99 € HT</span>
                    <span className="text-chocolat-doux">/ mois</span>
                  </span>
                  <span className="text-[0.92rem] text-chocolat">+ 2 % sur les commandes passées via Sweet Link</span>
                </p>
                <Link href="/inscription" className="sl-acc-bouton mt-2 w-full">
                  Essayer gratuitement
                  <ArrowRight aria-hidden className="sl-acc-fleche size-4" strokeWidth={2} />
                </Link>
              </article>
            </div>
          </div>
        </section>

        <section
          id="questions"
          aria-labelledby="titre-questions"
          className="mx-auto w-full max-w-7xl px-4 pb-24 sm:px-6"
        >
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div data-revele className="flex flex-col items-start gap-5">
              <Etiquette icone={<CirclePlay aria-hidden className="size-3.5" strokeWidth={1.8} />}>
                Ressources
              </Etiquette>
              <TitreSection id="titre-questions">
                Vos questions, <span className="sl-acc-surligne">nos réponses.</span>
              </TitreSection>
            </div>
            <div className="flex flex-col gap-3">
              {QUESTIONS.map((entree, rang) => (
                <details
                  key={entree.question}
                  data-revele
                  style={{ "--acc-delai": `${rang * 70}ms` } as Variables}
                  className="sl-acc-carte sl-acc-question group rounded-[1.4rem] px-5"
                >
                  <summary className="sl-acc-focus flex min-h-16 cursor-pointer items-center justify-between gap-4 rounded-[1.4rem] py-3 font-semibold text-chocolat">
                    {entree.question}
                    <span className="sl-acc-pastille sl-acc-plus size-9">
                      <Plus aria-hidden className="size-4" strokeWidth={2} />
                    </span>
                  </summary>
                  <p className="pb-5 leading-relaxed text-chocolat-doux">{entree.reponse}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="a-propos" aria-labelledby="titre-a-propos" className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6">
          <div
            data-revele
            className="relative overflow-hidden rounded-[2.5rem] bg-[linear-gradient(135deg,#fdebee_0%,#f9d9e0_55%,#f3c7d2_100%)] px-6 py-14 shadow-[0_40px_80px_-50px_rgb(201_79_112/0.6)] sm:px-12 lg:py-20"
          >
            <div aria-hidden className="sl-acc-volume sl-acc-derive top-[-30%] right-[-12%] size-[30rem] opacity-70" />
            <div className="relative grid items-center gap-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
              <div className="flex flex-col items-start gap-5">
                <Etiquette icone={<Heart aria-hidden className="size-3.5" strokeWidth={1.8} />}>À propos</Etiquette>
                <TitreSection id="titre-a-propos">
                  Le comptoir en ligne des{" "}
                  <span className="sl-acc-surligne [background-image:linear-gradient(100deg,#fffaf8,#fff0f3)]">
                    artisans de quartier.
                  </span>
                </TitreSection>
                <p className="max-w-xl leading-relaxed text-chocolat">
                  Sweet Link accompagne les boulangeries et pâtisseries qui font déjà vivre leur maison sur Instagram.
                  Notre idée : que chaque publication puisse devenir une commande, sans rien changer à vos habitudes de
                  comptoir.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link href="/inscription" className="sl-acc-bouton min-h-13 px-7">
                    Ouvrir ma boutique
                    <ArrowRight aria-hidden className="sl-acc-fleche size-4" strokeWidth={2} />
                  </Link>
                  <Link href="/connexion" className="sl-acc-bouton-doux min-h-13 px-6">
                    J’ai déjà un compte
                  </Link>
                </div>
              </div>
              <div aria-hidden className="relative mx-auto flex w-full max-w-[17rem] justify-center pb-[18%]">
                <div className="sl-acc-socle bottom-0 left-1/2 w-full -translate-x-1/2" />
                <div className="sl-acc-flotte relative z-10" style={{ "--acc-duree": "7s" } as Variables}>
                  <Marque
                    version="macaron"
                    alt=""
                    className="h-auto w-[13rem] drop-shadow-[0_22px_26px_rgb(150_50_80/0.28)]"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#f2d8dc] bg-blanc-chaud/60">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-10">
          <div className="col-span-2 flex flex-col items-start gap-3 md:col-span-1">
            <Marque className="-ml-1 h-11" />
            <p className="max-w-xs text-[0.9rem] leading-relaxed text-chocolat-doux">
              La boutique en ligne des boulangeries et pâtisseries, pensée pour Instagram et le retrait en boutique.
            </p>
          </div>
          {PIED_DE_PAGE.map((colonne) => (
            <nav key={colonne.titre} aria-label={colonne.titre} className="flex flex-col gap-1">
              <p className="text-[0.75rem] font-semibold tracking-[0.14em] text-chocolat-doux uppercase">
                {colonne.titre}
              </p>
              {colonne.liens.map((lien) =>
                lien.href.startsWith("#") ? (
                  <a key={lien.libelle} href={lien.href} className={CLASSES_LIEN_PIED}>
                    {lien.libelle}
                  </a>
                ) : (
                  <Link key={lien.libelle} href={lien.href} className={CLASSES_LIEN_PIED}>
                    {lien.libelle}
                  </Link>
                ),
              )}
            </nav>
          ))}
        </div>
        <div className="mx-auto w-full max-w-7xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] text-[0.82rem] text-chocolat-doux sm:px-6">
          © 2026 Sweet Link
        </div>
      </footer>

      <Revelations />
    </div>
  );
}
