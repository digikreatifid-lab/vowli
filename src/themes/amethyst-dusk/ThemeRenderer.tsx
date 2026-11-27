import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { AMETHYST_DUSK_KIT } from "@/themes/amethyst-dusk/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function AmethystDuskThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={AMETHYST_DUSK_KIT} />;
}
