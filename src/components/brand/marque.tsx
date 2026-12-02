import { cn } from "@/lib/cn";

/** Signature Sweet Link : nom éditorial, « Link » en italique. */
export function Marque({
  taille = "md",
  className,
}: {
  taille?: "sm" | "md" | "lg";
  className?: string;
}) {
  const texte = { sm: "text-[1.6rem]", md: "text-[2rem]", lg: "text-6xl" }[taille];
  return (
    <span className={cn("inline-flex items-baseline font-display leading-none tracking-[-0.01em] text-heading", texte, className)}>
      Sweet&nbsp;<em>Link</em>
    </span>
  );
}
