import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { ULOS_TOBA_KIT } from "@/themes/ulos-toba/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function UlosTobaThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={ULOS_TOBA_KIT} />;
}
