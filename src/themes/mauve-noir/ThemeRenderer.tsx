import { MAUVE_NOIR_KIT } from "@/themes/mauve-noir/theme.config";
import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import type { ThemeRendererProps } from "@/themes/types";

export function MauveNoirThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={MAUVE_NOIR_KIT} />;
}
