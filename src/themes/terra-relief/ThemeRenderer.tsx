import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { TERRA_RELIEF_KIT } from "@/themes/terra-relief/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function TerraReliefThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={TERRA_RELIEF_KIT} />;
}
