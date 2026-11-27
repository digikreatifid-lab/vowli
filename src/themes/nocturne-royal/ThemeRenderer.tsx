import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { NOCTURNE_ROYAL_KIT } from "@/themes/nocturne-royal/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function NocturneRoyalThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={NOCTURNE_ROYAL_KIT} />;
}
