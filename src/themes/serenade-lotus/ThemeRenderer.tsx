import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { SERENADE_LOTUS_KIT } from "@/themes/serenade-lotus/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function SerenadeLotusThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={SERENADE_LOTUS_KIT} />;
}
