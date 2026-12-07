import { NOIR_AND_PETAL_KIT } from "@/themes/noir-and-petal/theme.config";
import { KitThemeStage } from "@/themes/kit/KitThemeStage";
import type { ThemeRendererProps } from "@/themes/types";

export function NoirAndPetalThemeRenderer(props: ThemeRendererProps) {
  return <KitThemeStage {...props} kit={NOIR_AND_PETAL_KIT} />;
}
