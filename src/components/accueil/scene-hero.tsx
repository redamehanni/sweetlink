import {
  Bookmark,
  CalendarClock,
  Clapperboard,
  CircleUserRound,
  Ellipsis,
  Heart,
  House,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Send,
  ShoppingBag,
  ShoppingCart,
  SquarePlus,
} from "lucide-react";
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { SceneParallaxe } from "@/components/accueil/scene-parallaxe";
import { cn } from "@/lib/cn";
import macaron from "../../../public/accueil/macaron.webp";
import postCroissants from "../../../public/accueil/post-croissants.webp";
import scene from "../../../public/accueil/scene.webp";
import exclusivite from "../../../public/accueil/exclusivite.webp";
import tartelette from "../../../public/accueil/tartelette.webp";

type Calque = CSSProperties & Record<`--acc-${string}`, string | number>;

function Calque({ children, className, style }: { children: ReactNode; className?: string; style: Calque }) {
  return (
    <div aria-hidden className={cn("sl-acc-calque", className)} style={style}>
      {children}
    </div>
  );
}

/** Logo Instagram simplifié, dessiné pour la scène. */
export function GlypheInstagram({ className }: { className?: string }) {
  return (
    <span className={cn("sl-acc-glyphe-instagram grid place-items-center rounded-[28%]", className)}>
      <svg viewBox="0 0 24 24" className="size-[62%]" fill="none" stroke="#fff" strokeWidth={2}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="1" fill="#fff" stroke="none" />
      </svg>
    </span>
  );
}

function BarreEtat() {
  return (
    <div className="flex h-[2.2em] shrink-0 items-center justify-between px-[1.5em] pt-[0.3em] text-[0.78em] font-semibold">
      <span>9:41</span>
      <span className="flex items-end gap-[0.18em]">
        <span className="h-[0.45em] w-[0.22em] rounded-[0.1em] bg-current" />
        <span className="h-[0.65em] w-[0.22em] rounded-[0.1em] bg-current" />
        <span className="h-[0.85em] w-[0.22em] rounded-[0.1em] bg-current" />
        <span className="ml-[0.3em] h-[0.75em] w-[1.5em] rounded-[0.25em] border-[0.12em] border-current" />
      </span>
    </div>
  );
}

const STORIES = [
  { nom: "Gâteaux", image: exclusivite },
  { nom: "Tartes", image: tartelette },
  { nom: "Viennoiseries", image: postCroissants },
  { nom: "Macarons", image: macaron },
];

function TelephoneInstagram() {
  return (
    <div className="sl-acc-telephone">
      <div className="sl-acc-ecran">
        <BarreEtat />
        <div className="flex h-[2.3em] shrink-0 items-center justify-between px-[1em]">
          <span className="font-[family-name:var(--font-instrument)] text-[1.45em] italic">Instagram</span>
          <span className="flex gap-[0.7em]">
            <Heart className="size-[1.15em]" strokeWidth={1.8} />
            <Send className="size-[1.15em]" strokeWidth={1.8} />
          </span>
        </div>
        <div className="flex shrink-0 justify-between px-[0.8em] pt-[0.3em] pb-[0.5em]">
          {STORIES.map((story) => (
            <div key={story.nom} className="flex w-[3.2em] flex-col items-center gap-[0.25em]">
              <span className="sl-acc-anneau-story">
                <span className="block size-[2.6em] overflow-hidden rounded-full border-[0.14em] border-white bg-white">
                  <Image src={story.image} alt="" sizes="40px" className="size-full object-cover" />
                </span>
              </span>
              <span className="max-w-full truncate text-[0.52em]">{story.nom}</span>
            </div>
          ))}
        </div>
        <div className="flex h-[2.3em] shrink-0 items-center gap-[0.5em] border-t border-[#efefef] px-[0.9em]">
          <span className="sl-acc-anneau-story">
            <span className="block size-[1.45em] overflow-hidden rounded-full border-[0.1em] border-white">
              <Image src={postCroissants} alt="" sizes="24px" className="size-full object-cover" />
            </span>
          </span>
          <span className="text-[0.68em] font-semibold">boulangerie_du_parc</span>
          <Ellipsis className="ml-auto size-[1em]" />
        </div>
        <div className="relative aspect-square w-full shrink-0">
          <Image src={postCroissants} alt="" fill sizes="(min-width: 1024px) 140px, 25vw" className="object-cover" />
        </div>
        <div className="flex h-[2.1em] shrink-0 items-center gap-[0.75em] px-[0.9em]">
          <Heart className="size-[1.2em] fill-[#e4405f] text-[#e4405f]" strokeWidth={1.8} />
          <MessageCircle className="size-[1.2em]" strokeWidth={1.8} />
          <Send className="size-[1.2em]" strokeWidth={1.8} />
          <Bookmark className="ml-auto size-[1.2em]" strokeWidth={1.8} />
        </div>
        <div className="flex flex-col gap-[0.15em] px-[0.9em] text-[0.62em] leading-snug">
          <span className="font-semibold">342 J’aime</span>
          <span>
            <span className="font-semibold">boulangerie_du_parc</span> Notre nouvelle fournée du jour. Commandez via le
            lien en bio !
          </span>
        </div>
        <div className="mt-auto flex h-[2.6em] shrink-0 items-center justify-around border-t border-[#efefef]">
          <House className="size-[1.2em]" strokeWidth={1.8} />
          <Search className="size-[1.2em]" strokeWidth={1.8} />
          <SquarePlus className="size-[1.2em]" strokeWidth={1.8} />
          <Clapperboard className="size-[1.2em]" strokeWidth={1.8} />
          <CircleUserRound className="size-[1.2em]" strokeWidth={1.8} />
        </div>
      </div>
    </div>
  );
}

function TelephoneBoutique() {
  return (
    <div className="sl-acc-telephone">
      <div className="sl-acc-ecran bg-blanc-chaud text-chocolat">
        <BarreEtat />
        <div className="flex h-[2.6em] shrink-0 items-center justify-between px-[1em]">
          <span className="w-[1.3em]" />
          {/* eslint-disable-next-line @next/next/no-img-element -- logo vectoriel dans la maquette. */}
          <img src="/branding/logos/sweet-link-horizontal.svg" alt="" className="h-[2.1em] w-auto" />
          <ShoppingBag className="size-[1.25em]" strokeWidth={1.7} />
        </div>
        <div className="relative mx-[0.9em] h-[12.5em] shrink-0 overflow-hidden rounded-[1.3em] bg-[radial-gradient(circle_at_50%_40%,#fff4f6,#f9dfe5_70%,#f3ccd6)]">
          <Image
            src={tartelette}
            alt=""
            fill
            sizes="(min-width: 1024px) 160px, 30vw"
            className="sl-acc-melange object-contain p-[0.9em]"
          />
        </div>
        <div className="flex flex-col gap-[0.25em] px-[1.1em] pt-[0.9em]">
          <span className="font-[family-name:var(--font-fraunces)] text-[1.35em] leading-tight font-semibold">
            Tarte Framboise
          </span>
          <span className="text-[0.66em] text-chocolat-doux">Création du jour</span>
          <span className="pt-[0.2em] text-[1.05em] font-semibold">4,90 €</span>
        </div>
        <div className="flex items-center gap-[0.8em] px-[1.1em] pt-[0.7em] text-[0.8em]">
          <span className="grid size-[1.9em] place-items-center rounded-full border border-[#ecc4cc]">
            <Minus className="size-[0.9em]" strokeWidth={2} />
          </span>
          <span className="font-semibold">1</span>
          <span className="grid size-[1.9em] place-items-center rounded-full border border-[#ecc4cc]">
            <Plus className="size-[0.9em]" strokeWidth={2} />
          </span>
        </div>
        <div className="px-[1.1em] pt-[0.8em]">
          <span className="sl-acc-bouton min-h-0 w-full px-[1em] py-[0.75em] text-[0.74em]">Ajouter au panier</span>
        </div>
        <div className="mx-[1.1em] mt-[0.8em] flex items-center gap-[0.6em] rounded-[0.9em] bg-rose-clair px-[0.8em] py-[0.6em]">
          <CalendarClock className="size-[1.2em] shrink-0 text-framboise-profonde" strokeWidth={1.7} />
          <span className="flex flex-col text-[0.6em] leading-snug">
            <span className="font-semibold">Retrait en boutique</span>
            <span className="text-chocolat-doux">Aujourd’hui à partir de 16 h</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export function SceneHero({ className }: { className?: string }) {
  return (
    <SceneParallaxe
      className={className}
      description="Une publication Instagram d’une boulangerie mène à sa boutique Sweet Link, où le client ajoute une tarte framboise à son panier pour un retrait en boutique."
    >
      <Image
        src={scene}
        alt=""
        fill
        priority
        placeholder="blur"
        sizes="(min-width: 1024px) 60vw, 150vw"
        className="sl-acc-scene-fond object-cover"
      />

      <Calque
        style={{
          left: "27%",
          top: "73.5%",
          width: "22%",
          height: "5%",
          "--acc-profondeur": 0.3,
        }}
      >
        <div className="size-full rounded-[50%] bg-[radial-gradient(ellipse,rgb(140_50_75/0.32),transparent_70%)] blur-[3px]" />
      </Calque>
      <Calque
        style={{
          left: "46.5%",
          top: "75%",
          width: "23%",
          height: "5%",
          "--acc-profondeur": 0.4,
        }}
      >
        <div className="size-full rounded-[50%] bg-[radial-gradient(ellipse,rgb(140_50_75/0.34),transparent_70%)] blur-[3px]" />
      </Calque>

      <Calque
        className="z-10"
        style={{
          left: "26.5%",
          top: "10%",
          width: "23%",
          "--acc-tel": 23,
          "--acc-profondeur": 0.7,
        }}
      >
        <div className="sl-acc-apparait" style={{ "--acc-retard": "250ms" } as Calque}>
          <div className="sl-acc-flotte" style={{ "--acc-duree": "7.5s", "--acc-rotation": "-2deg" } as Calque}>
            <TelephoneInstagram />
          </div>
        </div>
      </Calque>

      <Calque
        className="z-20"
        style={{
          left: "47.5%",
          top: "13.5%",
          width: "22%",
          "--acc-tel": 22,
          "--acc-profondeur": 1.1,
        }}
      >
        <div className="sl-acc-apparait" style={{ "--acc-retard": "420ms" } as Calque}>
          <div
            className="sl-acc-flotte"
            style={
              {
                "--acc-duree": "8.5s",
                "--acc-decalage": "-3s",
                "--acc-rotation": "1.5deg",
              } as Calque
            }
          >
            <TelephoneBoutique />
          </div>
        </div>
      </Calque>

      <Calque
        className="z-30"
        style={{
          left: "41%",
          top: "27%",
          width: "13%",
          "--acc-profondeur": 1.3,
        }}
      >
        <svg
          viewBox="0 0 120 60"
          className="sl-acc-fleche-scene w-full overflow-visible"
          fill="none"
          strokeLinecap="round"
        >
          <path d="M6 48 C 30 10, 78 2, 108 26" pathLength={1} stroke="#fff" strokeWidth={9} />
          <path d="M6 48 C 30 10, 78 2, 108 26" pathLength={1} stroke="#d77f91" strokeWidth={5} />
          <path d="M92 14 L 110 27 L 89 33" pathLength={1} stroke="#fff" strokeWidth={9} strokeLinejoin="round" />
          <path d="M92 14 L 110 27 L 89 33" pathLength={1} stroke="#d77f91" strokeWidth={5} strokeLinejoin="round" />
        </svg>
      </Calque>

      <Calque
        className="z-30"
        style={{
          left: "20.5%",
          top: "23%",
          width: "8%",
          "--acc-profondeur": 1.6,
        }}
      >
        <div className="sl-acc-flotte" style={{ "--acc-duree": "6s", "--acc-rotation": "-12deg" } as Calque}>
          <GlypheInstagram className="aspect-square w-full shadow-[0_1.2cqw_2.4cqw_-0.8cqw_rgb(150_40_90/0.55)]" />
        </div>
      </Calque>

      <Calque
        className="z-30"
        style={{
          left: "66%",
          top: "9%",
          width: "8%",
          "--acc-profondeur": 1.6,
        }}
      >
        <div className="sl-acc-flotte" style={{ "--acc-duree": "6.5s", "--acc-decalage": "-2s" } as Calque}>
          <div className="relative grid aspect-square w-full place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff,#fdeff2)] text-framboise-profonde shadow-[0_1.2cqw_2.4cqw_-0.8cqw_rgb(150_40_90/0.45)]">
            <ShoppingCart className="size-[45%]" strokeWidth={1.8} />
            <span className="absolute -top-[6%] -right-[6%] grid size-[38%] place-items-center rounded-full bg-framboise-profonde text-[1.3cqw] font-semibold text-white">
              1
            </span>
          </div>
        </div>
      </Calque>

      <Calque
        className="sl-acc-melange z-30"
        style={{
          left: "14%",
          top: "62%",
          width: "14%",
          "--acc-profondeur": 2,
        }}
      >
        <div className="sl-acc-flotte" style={{ "--acc-duree": "9s", "--acc-rotation": "-10deg" } as Calque}>
          <Image src={macaron} alt="" sizes="(min-width: 1024px) 120px, 20vw" className="h-auto w-full" />
        </div>
      </Calque>
    </SceneParallaxe>
  );
}
