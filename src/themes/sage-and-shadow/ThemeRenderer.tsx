import { SAGE_AND_SHADOW_KIT } from "@/themes/sage-and-shadow/theme.config";
import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import type { ThemeRendererProps } from "@/themes/types";

export function SageAndShadowThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={SAGE_AND_SHADOW_KIT} />;
}
