import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { BLUE_MOON_KIT } from "@/themes/blue-moon/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function BlueMoonThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={BLUE_MOON_KIT} />;
}
