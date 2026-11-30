import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { resolveTheme } from "@/themes/resolve";
import type { StorefrontConfig } from "@/themes/schema";

export function ThemeRoot({
  config,
  className,
  children,
}: {
  config: StorefrontConfig;
  className?: string;
  children: ReactNode;
}) {
  const { style, attributs } = resolveTheme(config);
  return (
    <div {...attributs} style={style as CSSProperties} className={cn("sl-theme", className)}>
      {children}
    </div>
  );
}
