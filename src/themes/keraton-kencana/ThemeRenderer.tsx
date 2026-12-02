import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { KERATON_KENCANA_KIT } from "@/themes/keraton-kencana/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function KeratonKencanaThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={KERATON_KENCANA_KIT} />;
}
