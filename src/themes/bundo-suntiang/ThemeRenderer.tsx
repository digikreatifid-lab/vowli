import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { BUNDO_SUNTIANG_KIT } from "@/themes/bundo-suntiang/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function BundoSuntiangThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={BUNDO_SUNTIANG_KIT} />;
}
