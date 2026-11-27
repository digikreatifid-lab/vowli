import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { LUMIERE_ROYALE_KIT } from "@/themes/lumiere-royale/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function LumiereRoyaleThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={LUMIERE_ROYALE_KIT} />;
}
