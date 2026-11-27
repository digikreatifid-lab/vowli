import type { CSSProperties } from "react";
import { CoutureThemeStage } from "@/themes/shared/CoutureThemeStage";
import type { ThemeRendererProps } from "@/themes/types";

const MOON_NAVY_VARS: CSSProperties = {
  ["--theme-bg" as string]: "#21244F",
  ["--theme-surface" as string]: "#FFFCF3",
  ["--theme-band-bg" as string]: "#151735",
  ["--theme-band-ink" as string]: "#FFFFFF",
  ["--theme-ink" as string]: "#FFFFFF",
  ["--theme-muted" as string]: "#CFD5EE",
  ["--theme-accent" as string]: "#D7BB83",
  ["--theme-border" as string]: "#141746",
  ["--theme-btn-bg" as string]: "#B99A5C",
  ["--theme-btn-fg" as string]: "#FFFFFF",
  ["--theme-radius" as string]: "26px",
};

export function MoonNavyThemeRenderer(props: ThemeRendererProps) {
  return <CoutureThemeStage {...props} variant="moon-navy" themeVars={MOON_NAVY_VARS} />;
}
