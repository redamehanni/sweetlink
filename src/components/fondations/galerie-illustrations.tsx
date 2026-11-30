import Image from "next/image";
import { Decoration, libelleDecoration } from "@/components/brand/decoration";
import { CATEGORIES_ILLUSTRATION, listerIllustrations, type CategorieIllustration } from "@/illustrations/registry";
import { DECORATION_IDS } from "@/themes/types";

export function GalerieIllustrations() {
  const illustrations = listerIllustrations();

  return (
    <div className="flex flex-col gap-8">
      {(Object.keys(CATEGORIES_ILLUSTRATION) as CategorieIllustration[]).map((categorie) => (
        <section key={categorie} className="flex flex-col gap-3">
          <h3 className="text-xl">{CATEGORIES_ILLUSTRATION[categorie].label}</h3>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {illustrations
              .filter((illustration) => illustration.categorie === categorie)
              .map((illustration) => (
                <li key={illustration.id} className="flex flex-col items-center gap-1 rounded-card bg-surface p-2 text-center">
                  <Image src={illustration.src} alt={illustration.label} width={112} height={112} unoptimized className="size-24" />
                  <span className="text-xs font-medium text-heading">{illustration.label}</span>
                  <code className="text-[0.7rem] text-text-muted">{illustration.id}</code>
                </li>
              ))}
          </ul>
        </section>
      ))}

      <section className="flex flex-col gap-3">
        <h3 className="text-xl">Décorations</h3>
        <p className="text-sm text-text-muted">Elles prennent les couleurs du thème actif.</p>
        <ul className="flex flex-wrap gap-3">
          {DECORATION_IDS.map((id) => (
            <li key={id} className="flex w-24 flex-col items-center gap-1 rounded-card bg-surface p-2 text-center">
              <Decoration id={id} taille={48} />
              <span className="text-xs text-heading">{libelleDecoration(id)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
