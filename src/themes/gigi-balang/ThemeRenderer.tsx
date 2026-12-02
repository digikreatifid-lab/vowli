import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { GIGI_BALANG_KIT } from "@/themes/gigi-balang/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function GigiBalangThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={GIGI_BALANG_KIT} />;
}
