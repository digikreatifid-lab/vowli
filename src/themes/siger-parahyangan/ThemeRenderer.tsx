import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { SIGER_PARAHYANGAN_KIT } from "@/themes/siger-parahyangan/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function SigerParahyanganThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={SIGER_PARAHYANGAN_KIT} />;
}
