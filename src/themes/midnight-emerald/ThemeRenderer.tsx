import type { CSSProperties } from "react";
import { CoutureThemeStage } from "@/themes/shared/CoutureThemeStage";
import type { ThemeRendererProps } from "@/themes/types";

const MIDNIGHT_EMERALD_VARS: CSSProperties = {
  ["--theme-bg" as string]: "#0E4440",
  ["--theme-surface" as string]: "#063B37",
  ["--theme-band-bg" as string]: "#082220",
  ["--theme-band-ink" as string]: "#FFFFFF",
  ["--theme-ink" as string]: "#FFFFFF",
  ["--theme-muted" as string]: "#CBE5E1",
  ["--theme-accent" as string]: "#D7BB83",
  ["--theme-border" as string]: "#D7BB83",
  ["--theme-btn-bg" as string]: "#B99A5C",
  ["--theme-btn-fg" as string]: "#FFFFFF",
  ["--theme-radius" as string]: "26px",
};

export function MidnightEmeraldThemeRenderer(props: ThemeRendererProps) {
  return (
    <CoutureThemeStage
      {...props}
      variant="midnight-emerald"
      themeVars={MIDNIGHT_EMERALD_VARS}
    />
  );
}
