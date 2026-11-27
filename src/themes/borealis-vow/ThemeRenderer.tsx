import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { BOREALIS_VOW_KIT } from "@/themes/borealis-vow/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function BorealisVowThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={BOREALIS_VOW_KIT} />;
}
