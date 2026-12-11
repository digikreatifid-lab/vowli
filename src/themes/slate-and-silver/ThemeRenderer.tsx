import { SLATE_AND_SILVER_KIT } from "@/themes/slate-and-silver/theme.config";
import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import type { ThemeRendererProps } from "@/themes/types";

export function SlateAndSilverThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={SLATE_AND_SILVER_KIT} />;
}
