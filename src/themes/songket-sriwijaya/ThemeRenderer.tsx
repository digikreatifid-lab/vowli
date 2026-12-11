import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import { SONGKET_SRIWIJAYA_KIT } from "@/themes/songket-sriwijaya/theme.config";
import type { ThemeRendererProps } from "@/themes/types";

export function SongketSriwijayaThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={SONGKET_SRIWIJAYA_KIT} />;
}
