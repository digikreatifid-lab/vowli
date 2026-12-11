import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { PINTO_ACEH_KIT } from "@/themes/pinto-aceh/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function PintoAcehThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={PINTO_ACEH_KIT} />;
}
