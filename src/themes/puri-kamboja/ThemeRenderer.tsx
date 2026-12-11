import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { PURI_KAMBOJA_KIT } from "@/themes/puri-kamboja/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function PuriKambojaThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={PURI_KAMBOJA_KIT} />;
}
