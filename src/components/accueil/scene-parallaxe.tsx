"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Décale légèrement les calques de la scène selon la position du pointeur (souris uniquement). */
export function SceneParallaxe({
  children,
  className,
  description,
}: {
  children: ReactNode;
  className?: string;
  description: string;
}) {
  const scene = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scene.current;
    if (!element) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let image = 0;
    const suivre = (evenement: PointerEvent) => {
      cancelAnimationFrame(image);
      image = requestAnimationFrame(() => {
        const zone = element.getBoundingClientRect();
        const x = (evenement.clientX - zone.left) / zone.width - 0.5;
        const y = (evenement.clientY - zone.top) / zone.height - 0.5;
        element.style.setProperty("--acc-px", Math.max(-0.6, Math.min(0.6, x)).toFixed(3));
        element.style.setProperty("--acc-py", Math.max(-0.6, Math.min(0.6, y)).toFixed(3));
      });
    };
    const revenir = () => {
      cancelAnimationFrame(image);
      element.style.setProperty("--acc-px", "0");
      element.style.setProperty("--acc-py", "0");
    };
    const zoneSuivie = element.closest("section") ?? element;
    zoneSuivie.addEventListener("pointermove", suivre as EventListener);
    zoneSuivie.addEventListener("pointerleave", revenir);
    return () => {
      cancelAnimationFrame(image);
      zoneSuivie.removeEventListener("pointermove", suivre as EventListener);
      zoneSuivie.removeEventListener("pointerleave", revenir);
    };
  }, []);

  return (
    <div ref={scene} role="img" aria-label={description} className={cn("sl-acc-scene", className)}>
      {children}
    </div>
  );
}
