"use client";

import * as Dialogue from "@radix-ui/react-dialog";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { Marque } from "@/components/brand/marque";
import { GroupeSelection } from "@/components/accueil/groupe-selection";
import { NAVIGATION, type EntreeMenu } from "@/components/accueil/navigation";
import { cn } from "@/lib/cn";

/** Ancre de la page en `<a>`, autre route en `Link`. */
function Lien({ href, ...props }: ComponentProps<"a"> & { href: string }) {
  if (href.startsWith("#")) return <a href={href} {...props} />;
  return <Link href={href} {...props} />;
}

function EntreeDeMenu({ entree, ...props }: { entree: EntreeMenu } & Omit<ComponentProps<"a">, "href">) {
  const Icone = entree.icone;
  return (
    <Lien
      {...props}
      href={entree.href}
      className="sl-acc-focus group/entree flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-200 hover:bg-rose-clair"
    >
      <span className="sl-acc-pastille size-10 transition-transform duration-300 group-hover/entree:scale-105">
        <Icone aria-hidden className="size-[1.15rem]" strokeWidth={1.6} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="flex items-center gap-2 text-[0.92rem] font-semibold text-chocolat">
          {entree.titre}
          {entree.mention ? (
            <span className="rounded-full bg-rose-clair px-2 py-0.5 text-[0.68rem] font-semibold text-framboise-encre">
              {entree.mention}
            </span>
          ) : null}
        </span>
        <span className="text-[0.8rem] text-chocolat-doux">{entree.description}</span>
      </span>
    </Lien>
  );
}

function MenuDeroulant({ libelle, entrees }: { libelle: string; entrees: EntreeMenu[] }) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!ouvert) return;
    const fermerDehors = (evenement: PointerEvent) => {
      if (!zone.current?.contains(evenement.target as Node)) setOuvert(false);
    };
    const fermerEchap = (evenement: KeyboardEvent) => {
      if (evenement.key === "Escape") setOuvert(false);
    };
    document.addEventListener("pointerdown", fermerDehors);
    document.addEventListener("keydown", fermerEchap);
    return () => {
      document.removeEventListener("pointerdown", fermerDehors);
      document.removeEventListener("keydown", fermerEchap);
    };
  }, [ouvert]);

  return (
    <div ref={zone} className="relative">
      <button
        type="button"
        data-selection
        aria-expanded={ouvert}
        aria-controls={id}
        onClick={() => setOuvert((valeur) => !valeur)}
        className="sl-acc-focus relative z-10 inline-flex min-h-11 items-center gap-1 rounded-full px-3.5 text-[0.92rem] font-medium text-chocolat"
      >
        {libelle}
        <ChevronDown
          aria-hidden
          className={cn("size-4 transition-transform duration-300", ouvert && "rotate-180")}
          strokeWidth={1.75}
        />
      </button>
      {ouvert ? (
        <div
          id={id}
          className="sl-acc-carte sl-acc-menu absolute top-full left-1/2 z-50 mt-3 w-[22rem] -translate-x-1/2 p-2"
        >
          <ul className="flex flex-col">
            {entrees.map((entree) => (
              <li key={entree.titre}>
                <EntreeDeMenu entree={entree} onClick={() => setOuvert(false)} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function TiroirMobile() {
  return (
    <Dialogue.Root>
      <Dialogue.Trigger asChild>
        <button
          type="button"
          aria-label="Ouvrir le menu"
          className="sl-acc-focus grid size-11 place-items-center rounded-full border border-[#ecc4cc] bg-blanc-chaud/80 text-chocolat lg:hidden"
        >
          <Menu aria-hidden className="size-5" strokeWidth={1.75} />
        </button>
      </Dialogue.Trigger>
      <Dialogue.Portal>
        <Dialogue.Overlay className="sl-acc-voile fixed inset-0 z-50 bg-[rgb(73_51_47/0.28)] backdrop-blur-[2px]" />
        <Dialogue.Content className="sl-acc sl-acc-tiroir fixed inset-y-0 right-0 z-50 flex w-[min(24rem,100%)] flex-col overflow-y-auto bg-creme-ivoire pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[-24px_0_60px_-30px_rgb(73_51_47/0.45)]">
          <div className="flex items-center justify-between px-4 pt-3">
            <Marque className="-ml-1 h-10" />
            <Dialogue.Close asChild>
              <button
                type="button"
                aria-label="Fermer le menu"
                className="sl-acc-focus grid size-11 place-items-center rounded-full text-chocolat hover:bg-rose-clair"
              >
                <X aria-hidden className="size-5" strokeWidth={1.75} />
              </button>
            </Dialogue.Close>
          </div>
          <Dialogue.Title className="sr-only">Menu</Dialogue.Title>
          <Dialogue.Description className="sr-only">Rubriques de la page et accès au compte.</Dialogue.Description>
          <nav aria-label="Navigation principale" className="flex flex-col gap-5 px-4 pt-6">
            {NAVIGATION.map((rubrique) =>
              rubrique.entrees ? (
                <div key={rubrique.libelle} className="flex flex-col gap-1">
                  <p className="px-3 text-[0.72rem] font-semibold tracking-[0.14em] text-chocolat-doux uppercase">
                    {rubrique.libelle}
                  </p>
                  <ul>
                    {rubrique.entrees.map((entree) => (
                      <li key={entree.titre}>
                        <Dialogue.Close asChild>
                          <EntreeDeMenu entree={entree} />
                        </Dialogue.Close>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <Dialogue.Close asChild key={rubrique.libelle}>
                  <Lien
                    href={rubrique.href ?? "#"}
                    className="sl-acc-focus flex min-h-12 items-center rounded-2xl px-3 text-[1.05rem] font-semibold text-chocolat hover:bg-rose-clair"
                  >
                    {rubrique.libelle}
                  </Lien>
                </Dialogue.Close>
              ),
            )}
          </nav>
          <div className="mt-auto flex flex-col gap-3 px-4 pt-8">
            <Link href="/inscription" className="sl-acc-bouton">
              Essayer gratuitement
              <ArrowRight aria-hidden className="sl-acc-fleche size-4" strokeWidth={2} />
            </Link>
            <Link href="/connexion" className="sl-acc-bouton-doux">
              Se connecter
            </Link>
          </div>
        </Dialogue.Content>
      </Dialogue.Portal>
    </Dialogue.Root>
  );
}

export function EnTeteAccueil() {
  return (
    <header className="sl-acc-entete sticky top-0 z-40">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="Sweet Link, accueil"
          className="sl-acc-focus inline-flex min-h-11 shrink-0 items-center rounded-lg"
        >
          <Marque className="-ml-1 h-10 sm:h-11" />
        </Link>

        <nav aria-label="Navigation principale" className="hidden flex-1 justify-center lg:flex">
          <GroupeSelection
            className="flex items-center gap-0.5"
            classeIndicateur="[--acc-selection-fond:linear-gradient(180deg,#fdeef1,#fbe1e7)] [--acc-selection-ombre:0_6px_14px_-10px_rgb(201_79_112/0.5)]"
          >
            {NAVIGATION.map((rubrique) =>
              rubrique.entrees ? (
                <MenuDeroulant key={rubrique.libelle} libelle={rubrique.libelle} entrees={rubrique.entrees} />
              ) : (
                <Lien
                  key={rubrique.libelle}
                  href={rubrique.href ?? "#"}
                  data-selection
                  className="sl-acc-focus relative z-10 inline-flex min-h-11 items-center rounded-full px-3.5 text-[0.92rem] font-medium text-chocolat"
                >
                  {rubrique.libelle}
                </Lien>
              ),
            )}
          </GroupeSelection>
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <Link href="/connexion" className="sl-acc-bouton-doux hidden min-h-11 px-5 text-[0.9rem] sm:inline-flex">
            Se connecter
          </Link>
          <Link href="/inscription" className="sl-acc-bouton min-h-11 px-4 text-[0.9rem] sm:px-5">
            <span className="sm:hidden">Essayer</span>
            <span className="hidden sm:inline">Essayer gratuitement</span>
            <ArrowRight aria-hidden className="sl-acc-fleche size-4" strokeWidth={2} />
          </Link>
          <TiroirMobile />
        </div>
      </div>
    </header>
  );
}
