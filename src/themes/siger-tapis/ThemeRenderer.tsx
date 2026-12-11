import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { SIGER_TAPIS_KIT } from "@/themes/siger-tapis/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function SigerTapisThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={SIGER_TAPIS_KIT} />;
}
