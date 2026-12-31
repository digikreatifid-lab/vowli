import type { ComponentType } from "react";
import { THEME_CATALOG_LIST } from "@/themes/catalog";
import { MidnightEmeraldThemeRenderer } from "@/themes/midnight-emerald/ThemeRenderer";
import { MoonNavyThemeRenderer } from "@/themes/moon-navy/ThemeRenderer";
import { SeraphineThemeRenderer } from "@/themes/seraphine/ThemeRenderer";
import { JardinIvoireThemeRenderer } from "@/themes/jardin-ivoire/ThemeRenderer";
import { LumiereRoyaleThemeRenderer } from "@/themes/lumiere-royale/ThemeRenderer";
import { CelestiaFrostThemeRenderer } from "@/themes/celestia-frost/ThemeRenderer";
import { AmethystDuskThemeRenderer } from "@/themes/amethyst-dusk/ThemeRenderer";
import { NocturneRoyalThemeRenderer } from "@/themes/nocturne-royal/ThemeRenderer";
import { BorealisVowThemeRenderer } from "@/themes/borealis-vow/ThemeRenderer";
import { BlueMoonThemeRenderer } from "@/themes/blue-moon/ThemeRenderer";
import { TerraReliefThemeRenderer } from "@/themes/terra-relief/ThemeRenderer";
import { AutumnMistThemeRenderer } from "@/themes/autumn-mist/ThemeRenderer";
import { ZenHarmonyThemeRenderer } from "@/themes/zen-harmony/ThemeRenderer";
import { SylvanMistThemeRenderer } from "@/themes/sylvan-mist/ThemeRenderer";
import { SerenadeLotusThemeRenderer } from "@/themes/serenade-lotus/ThemeRenderer";
import { KeratonKencanaThemeRenderer } from "@/themes/keraton-kencana/ThemeRenderer";
import { GigiBalangThemeRenderer } from "@/themes/gigi-balang/ThemeRenderer";
import { BundoSuntiangThemeRenderer } from "@/themes/bundo-suntiang/ThemeRenderer";
import { UlosTobaThemeRenderer } from "@/themes/ulos-toba/ThemeRenderer";
import { PuriKambojaThemeRenderer } from "@/themes/puri-kamboja/ThemeRenderer";
import { SigerParahyanganThemeRenderer } from "@/themes/siger-parahyangan/ThemeRenderer";
import { SongketSriwijayaThemeRenderer } from "@/themes/songket-sriwijaya/ThemeRenderer";
import { BallaKencanaThemeRenderer } from "@/themes/balla-kencana/ThemeRenderer";
import { PintoAcehThemeRenderer } from "@/themes/pinto-aceh/ThemeRenderer";
import { MonochromeAtelierThemeRenderer } from "@/themes/monochrome-atelier/ThemeRenderer";
import { SableAndSandThemeRenderer } from "@/themes/sable-and-sand/ThemeRenderer";
import { SageAndShadowThemeRenderer } from "@/themes/sage-and-shadow/ThemeRenderer";
import { SlateAndSilverThemeRenderer } from "@/themes/slate-and-silver/ThemeRenderer";
import { MauveNoirThemeRenderer } from "@/themes/mauve-noir/ThemeRenderer";
import { NoirAndPetalThemeRenderer } from "@/themes/noir-and-petal/ThemeRenderer";
import { SigerTapisThemeRenderer } from "@/themes/siger-tapis/ThemeRenderer";
import type { ThemeDefinition, ThemeRendererProps } from "@/themes/types";

/** Komponen tampilan tiap tema. Data tema (nama, paket, warna) ada di catalog.ts. */
const THEME_COMPONENTS: Readonly<Record<string, ComponentType<ThemeRendererProps>>> = {
  "moon-navy": MoonNavyThemeRenderer,
  "midnight-emerald": MidnightEmeraldThemeRenderer,
  seraphine: SeraphineThemeRenderer,
  "jardin-ivoire": JardinIvoireThemeRenderer,
  "serenade-lotus": SerenadeLotusThemeRenderer,
  "sylvan-mist": SylvanMistThemeRenderer,
  "lumiere-royale": LumiereRoyaleThemeRenderer,
  "celestia-frost": CelestiaFrostThemeRenderer,
  "amethyst-dusk": AmethystDuskThemeRenderer,
  "nocturne-royal": NocturneRoyalThemeRenderer,
  "borealis-vow": BorealisVowThemeRenderer,
  "blue-moon": BlueMoonThemeRenderer,
  "terra-relief": TerraReliefThemeRenderer,
  "autumn-mist": AutumnMistThemeRenderer,
  "zen-harmony": ZenHarmonyThemeRenderer,
  "keraton-kencana": KeratonKencanaThemeRenderer,
  "gigi-balang": GigiBalangThemeRenderer,
  "bundo-suntiang": BundoSuntiangThemeRenderer,
  "ulos-toba": UlosTobaThemeRenderer,
  "puri-kamboja": PuriKambojaThemeRenderer,
  "siger-parahyangan": SigerParahyanganThemeRenderer,
  "songket-sriwijaya": SongketSriwijayaThemeRenderer,
  "balla-kencana": BallaKencanaThemeRenderer,
  "pinto-aceh": PintoAcehThemeRenderer,
  "siger-tapis": SigerTapisThemeRenderer,
  "monochrome-atelier": MonochromeAtelierThemeRenderer,
  "sable-and-sand": SableAndSandThemeRenderer,
  "sage-and-shadow": SageAndShadowThemeRenderer,
  "slate-and-silver": SlateAndSilverThemeRenderer,
  "mauve-noir": MauveNoirThemeRenderer,
  "noir-and-petal": NoirAndPetalThemeRenderer,
};

export const THEME_REGISTRY: Readonly<Record<string, ThemeDefinition>> = Object.fromEntries(
  THEME_CATALOG_LIST.map((entry) => {
    const Component = THEME_COMPONENTS[entry.id];
    if (!Component) throw new Error(`Komponen tema "${entry.id}" belum didaftarkan di registry.ts`);
    return [entry.id, { ...entry, Component }];
  }),
);

/** Tema paket Lite sekaligus cadangan bila theme_id tidak dikenal. */
export const LITE_FALLBACK_THEME_ID = "jardin-ivoire";

export const THEME_LIST: ReadonlyArray<ThemeDefinition> = Object.values(THEME_REGISTRY);

export function getThemeDefinition(themeId: string): ThemeDefinition {
  const found = THEME_REGISTRY[themeId];
  if (found) return found;
  return THEME_REGISTRY[LITE_FALLBACK_THEME_ID]!;
}
