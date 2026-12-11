import { SABLE_AND_SAND_KIT } from "@/themes/sable-and-sand/theme.config";
import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import type { ThemeRendererProps } from "@/themes/types";

export function SableAndSandThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={SABLE_AND_SAND_KIT} />;
}
