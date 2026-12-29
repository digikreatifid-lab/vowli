import type { ThemeKit } from "@/themes/kit/types";
import { JARDIN_IVOIRE_KIT } from "@/themes/jardin-ivoire/theme.config";
import { LUMIERE_ROYALE_KIT } from "@/themes/lumiere-royale/theme.config";
import { CELESTIA_FROST_KIT } from "@/themes/celestia-frost/theme.config";
import { AMETHYST_DUSK_KIT } from "@/themes/amethyst-dusk/theme.config";
import { NOCTURNE_ROYAL_KIT } from "@/themes/nocturne-royal/theme.config";
import { BOREALIS_VOW_KIT } from "@/themes/borealis-vow/theme.config";
import { BLUE_MOON_KIT } from "@/themes/blue-moon/theme.config";
import { TERRA_RELIEF_KIT } from "@/themes/terra-relief/theme.config";
import { AUTUMN_MIST_KIT } from "@/themes/autumn-mist/theme.config";
import { ZEN_HARMONY_KIT } from "@/themes/zen-harmony/theme.config";
import { SYLVAN_MIST_KIT } from "@/themes/sylvan-mist/theme.config";
import { SERENADE_LOTUS_KIT } from "@/themes/serenade-lotus/theme.config";
import { KERATON_KENCANA_KIT } from "@/themes/keraton-kencana/theme.config";
import { GIGI_BALANG_KIT } from "@/themes/gigi-balang/theme.config";
import { BUNDO_SUNTIANG_KIT } from "@/themes/bundo-suntiang/theme.config";
import { ULOS_TOBA_KIT } from "@/themes/ulos-toba/theme.config";
import { PURI_KAMBOJA_KIT } from "@/themes/puri-kamboja/theme.config";
import { SIGER_PARAHYANGAN_KIT } from "@/themes/siger-parahyangan/theme.config";
import { SONGKET_SRIWIJAYA_KIT } from "@/themes/songket-sriwijaya/theme.config";
import { BALLA_KENCANA_KIT } from "@/themes/balla-kencana/theme.config";
import { PINTO_ACEH_KIT } from "@/themes/pinto-aceh/theme.config";
import { MONOCHROME_ATELIER_KIT } from "@/themes/monochrome-atelier/theme.config";
import { SABLE_AND_SAND_KIT } from "@/themes/sable-and-sand/theme.config";
import { SAGE_AND_SHADOW_KIT } from "@/themes/sage-and-shadow/theme.config";
import { SLATE_AND_SILVER_KIT } from "@/themes/slate-and-silver/theme.config";
import { MAUVE_NOIR_KIT } from "@/themes/mauve-noir/theme.config";
import { NOIR_AND_PETAL_KIT } from "@/themes/noir-and-petal/theme.config";
import { SIGER_TAPIS_KIT } from "@/themes/siger-tapis/theme.config";
import { SERAPHINE_KIT } from "@/themes/seraphine/theme.config";

/** Konfigurasi Theme Kit per tema (warna, aset, efek). Hanya data, tanpa komponen. */
export const THEME_KITS: Readonly<Record<string, ThemeKit>> = Object.fromEntries(
  [
    JARDIN_IVOIRE_KIT,
    LUMIERE_ROYALE_KIT,
    CELESTIA_FROST_KIT,
    AMETHYST_DUSK_KIT,
    NOCTURNE_ROYAL_KIT,
    BOREALIS_VOW_KIT,
    BLUE_MOON_KIT,
    TERRA_RELIEF_KIT,
    AUTUMN_MIST_KIT,
    ZEN_HARMONY_KIT,
    SYLVAN_MIST_KIT,
    SERENADE_LOTUS_KIT,
    KERATON_KENCANA_KIT,
    GIGI_BALANG_KIT,
    BUNDO_SUNTIANG_KIT,
    ULOS_TOBA_KIT,
    PURI_KAMBOJA_KIT,
    SIGER_PARAHYANGAN_KIT,
    SONGKET_SRIWIJAYA_KIT,
    BALLA_KENCANA_KIT,
    PINTO_ACEH_KIT,
    MONOCHROME_ATELIER_KIT,
    SABLE_AND_SAND_KIT,
    SAGE_AND_SHADOW_KIT,
    SLATE_AND_SILVER_KIT,
    MAUVE_NOIR_KIT,
    NOIR_AND_PETAL_KIT,
    SIGER_TAPIS_KIT,
    SERAPHINE_KIT,
  ].map((kit) => [kit.id, kit]),
);
