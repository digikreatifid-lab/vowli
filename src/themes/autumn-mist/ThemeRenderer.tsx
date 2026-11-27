import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { AUTUMN_MIST_KIT } from "@/themes/autumn-mist/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function AutumnMistThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={AUTUMN_MIST_KIT} />;
}
