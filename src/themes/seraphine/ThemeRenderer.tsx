import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { SERAPHINE_KIT } from "@/themes/seraphine/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function SeraphineThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={SERAPHINE_KIT} />;
}
