import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { CELESTIA_FROST_KIT } from "@/themes/celestia-frost/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function CelestiaFrostThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={CELESTIA_FROST_KIT} />;
}
