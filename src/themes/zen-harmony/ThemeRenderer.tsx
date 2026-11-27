import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { ZEN_HARMONY_KIT } from "@/themes/zen-harmony/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function ZenHarmonyThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={ZEN_HARMONY_KIT} />;
}
