import { MONOCHROME_ATELIER_KIT } from "@/themes/monochrome-atelier/theme.config";
import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import type { ThemeRendererProps } from "@/themes/types";

export function MonochromeAtelierThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={MONOCHROME_ATELIER_KIT} />;
}
