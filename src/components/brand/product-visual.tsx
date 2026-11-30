import Image from "next/image";
import {
  resolveProductVisual,
  type ProduitVisuel,
} from "@/illustrations/resolve-visual";
import { cn } from "@/lib/cn";
import type { DisplayMode } from "@/themes/types";

export function ProductVisual({
  produit,
  mode,
  nom,
  className,
  tailles = "(min-width: 768px) 30vw, 46vw",
  prioritaire = false,
}: {
  produit: ProduitVisuel;
  mode: DisplayMode;
  nom: string;
  className?: string;
  tailles?: string;
  prioritaire?: boolean;
}) {
  const visuel = resolveProductVisual(produit, mode);

  return (
    <div
      data-type={visuel.type}
      className={cn(
        "sl-product-visual relative overflow-hidden rounded-[calc(var(--sl-radius-card)*0.72)] [aspect-ratio:var(--card-ratio)]",
        visuel.type === "illustration" && "grid place-items-center p-[11%]",
        className,
      )}
    >
      {visuel.type === "photo" ? (
        <Image
          src={visuel.src}
          alt={nom}
          fill
          sizes={tailles}
          priority={prioritaire}
          className="object-cover"
        />
      ) : (
        <Image
          src={visuel.illustration.src}
          alt=""
          width={512}
          height={512}
          sizes={tailles}
          priority={prioritaire}
          className="h-full w-full object-contain"
        />
      )}
    </div>
  );
}
