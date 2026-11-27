import { JARDIN_IVOIRE_KIT } from "@/themes/jardin-ivoire/theme.config";
import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import type { ThemeRendererProps } from "@/themes/types";

export function JardinIvoireThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={JARDIN_IVOIRE_KIT} />;
}
