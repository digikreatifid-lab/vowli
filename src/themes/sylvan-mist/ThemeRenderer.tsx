import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { SYLVAN_MIST_KIT } from "@/themes/sylvan-mist/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function SylvanMistThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={SYLVAN_MIST_KIT} />;
}
