import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { BALLA_KENCANA_KIT } from "@/themes/balla-kencana/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function BallaKencanaThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={BALLA_KENCANA_KIT} />;
}
