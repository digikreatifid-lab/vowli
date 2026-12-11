import { MidnightEmeraldThemeRenderer } from "@/themes/midnight-emerald/ThemeRenderer";
import { MoonNavyThemeRenderer } from "@/themes/moon-navy/ThemeRenderer";
import { SeraphineThemeRenderer } from "@/themes/seraphine/ThemeRenderer";
import { JardinIvoireThemeRenderer } from "@/themes/jardin-ivoire/ThemeRenderer";
import { JARDIN_IVOIRE_KIT } from "@/themes/jardin-ivoire/theme.config";
import { kitDesktopPanel } from "@/themes/kit/types";
import { LumiereRoyaleThemeRenderer } from "@/themes/lumiere-royale/ThemeRenderer";
import { LUMIERE_ROYALE_KIT } from "@/themes/lumiere-royale/theme.config";
import { CelestiaFrostThemeRenderer } from "@/themes/celestia-frost/ThemeRenderer";
import { CELESTIA_FROST_KIT } from "@/themes/celestia-frost/theme.config";
import { AmethystDuskThemeRenderer } from "@/themes/amethyst-dusk/ThemeRenderer";
import { AMETHYST_DUSK_KIT } from "@/themes/amethyst-dusk/theme.config";
import { NocturneRoyalThemeRenderer } from "@/themes/nocturne-royal/ThemeRenderer";
import { NOCTURNE_ROYAL_KIT } from "@/themes/nocturne-royal/theme.config";
import { BorealisVowThemeRenderer } from "@/themes/borealis-vow/ThemeRenderer";
import { BOREALIS_VOW_KIT } from "@/themes/borealis-vow/theme.config";
import { BlueMoonThemeRenderer } from "@/themes/blue-moon/ThemeRenderer";
import { BLUE_MOON_KIT } from "@/themes/blue-moon/theme.config";
import { TerraReliefThemeRenderer } from "@/themes/terra-relief/ThemeRenderer";
import { TERRA_RELIEF_KIT } from "@/themes/terra-relief/theme.config";
import { AutumnMistThemeRenderer } from "@/themes/autumn-mist/ThemeRenderer";
import { AUTUMN_MIST_KIT } from "@/themes/autumn-mist/theme.config";
import { ZenHarmonyThemeRenderer } from "@/themes/zen-harmony/ThemeRenderer";
import { ZEN_HARMONY_KIT } from "@/themes/zen-harmony/theme.config";
import { SylvanMistThemeRenderer } from "@/themes/sylvan-mist/ThemeRenderer";
import { SYLVAN_MIST_KIT } from "@/themes/sylvan-mist/theme.config";
import { SerenadeLotusThemeRenderer } from "@/themes/serenade-lotus/ThemeRenderer";
import { SERENADE_LOTUS_KIT } from "@/themes/serenade-lotus/theme.config";
import { KeratonKencanaThemeRenderer } from "@/themes/keraton-kencana/ThemeRenderer";
import { KERATON_KENCANA_KIT } from "@/themes/keraton-kencana/theme.config";
import { GigiBalangThemeRenderer } from "@/themes/gigi-balang/ThemeRenderer";
import { GIGI_BALANG_KIT } from "@/themes/gigi-balang/theme.config";
import { BundoSuntiangThemeRenderer } from "@/themes/bundo-suntiang/ThemeRenderer";
import { BUNDO_SUNTIANG_KIT } from "@/themes/bundo-suntiang/theme.config";
import { UlosTobaThemeRenderer } from "@/themes/ulos-toba/ThemeRenderer";
import { ULOS_TOBA_KIT } from "@/themes/ulos-toba/theme.config";
import { PuriKambojaThemeRenderer } from "@/themes/puri-kamboja/ThemeRenderer";
import { PURI_KAMBOJA_KIT } from "@/themes/puri-kamboja/theme.config";
import { SigerParahyanganThemeRenderer } from "@/themes/siger-parahyangan/ThemeRenderer";
import { SIGER_PARAHYANGAN_KIT } from "@/themes/siger-parahyangan/theme.config";
import { SongketSriwijayaThemeRenderer } from "@/themes/songket-sriwijaya/ThemeRenderer";
import { SONGKET_SRIWIJAYA_KIT } from "@/themes/songket-sriwijaya/theme.config";
import { BallaKencanaThemeRenderer } from "@/themes/balla-kencana/ThemeRenderer";
import { BALLA_KENCANA_KIT } from "@/themes/balla-kencana/theme.config";
import { PintoAcehThemeRenderer } from "@/themes/pinto-aceh/ThemeRenderer";
import { PINTO_ACEH_KIT } from "@/themes/pinto-aceh/theme.config";
import { MonochromeAtelierThemeRenderer } from "@/themes/monochrome-atelier/ThemeRenderer";
import { MONOCHROME_ATELIER_KIT } from "@/themes/monochrome-atelier/theme.config";
import { SableAndSandThemeRenderer } from "@/themes/sable-and-sand/ThemeRenderer";
import { SABLE_AND_SAND_KIT } from "@/themes/sable-and-sand/theme.config";
import { SageAndShadowThemeRenderer } from "@/themes/sage-and-shadow/ThemeRenderer";
import { SAGE_AND_SHADOW_KIT } from "@/themes/sage-and-shadow/theme.config";
import { SlateAndSilverThemeRenderer } from "@/themes/slate-and-silver/ThemeRenderer";
import { SLATE_AND_SILVER_KIT } from "@/themes/slate-and-silver/theme.config";
import { MauveNoirThemeRenderer } from "@/themes/mauve-noir/ThemeRenderer";
import { MAUVE_NOIR_KIT } from "@/themes/mauve-noir/theme.config";
import { NoirAndPetalThemeRenderer } from "@/themes/noir-and-petal/ThemeRenderer";
import { NOIR_AND_PETAL_KIT } from "@/themes/noir-and-petal/theme.config";
import { SigerTapisThemeRenderer } from "@/themes/siger-tapis/ThemeRenderer";
import { SIGER_TAPIS_KIT } from "@/themes/siger-tapis/theme.config";
import { SERAPHINE_KIT } from "@/themes/seraphine/theme.config";
import type { ThemeDefinition } from "@/themes/types";

export const THEME_REGISTRY: Readonly<Record<string, ThemeDefinition>> = {
  "moon-navy": {
    id: "moon-navy",
    name: "Moon Navy",
    description:
      "Langit malam berbintang, air terjun biru berkabut, kartu kapsul porselen, dan aksen emas sampanye.",
    minTier: "pro",
    supports3d: true,
    palettePreview: {
      bg: "#21244F",
      surface: "#FFFCF3",
      accent: "#D7BB83",
      ink: "#FFFFFF",
    },
    Component: MoonNavyThemeRenderer,
  },
  "midnight-emerald": {
    id: "midnight-emerald",
    name: "Midnight Emerald",
    description:
      "Lembah pinus zamrud bercahaya rembulan, lambang cermin cameo emas, dan kartu kaca zamrud.",
    minTier: "pro",
    supports3d: true,
    palettePreview: {
      bg: "#0E4440",
      surface: "#063B37",
      accent: "#D7BB83",
      ink: "#FFFFFF",
    },
    Component: MidnightEmeraldThemeRenderer,
  },
  seraphine: {
    id: "seraphine",
    name: "Seraphine",
    description:
      "Ilustrasi kastel Toile de Jouy biru periwinkle, bingkai oval garis ganda, dan buket iris-peony.",
    minTier: "pro",
    supports3d: true,
    palettePreview: {
      bg: "#FBF8FA",
      surface: "#FFFFFF",
      accent: "#8094C9",
      ink: "#4B587A",
    },
    desktopPanel: kitDesktopPanel(SERAPHINE_KIT),
    Component: SeraphineThemeRenderer,
  },
  "jardin-ivoire": {
    id: "jardin-ivoire",
    name: "Jardin Ivoire",
    description:
      "Gapura besi emas di taman Prancis, tirai sifon gading, ranunculus peach, dan cermin oval berukir.",
    minTier: "lite",
    supports3d: true,
    palettePreview: {
      bg: "#FBF6EE",
      surface: "#FFFDF9",
      accent: "#A27837",
      ink: "#5E4D3B",
    },
    desktopPanel: kitDesktopPanel(JARDIN_IVOIRE_KIT),
    Component: JardinIvoireThemeRenderer,
  },
  "serenade-lotus": {
    id: "serenade-lotus",
    name: "Serenade Lotus",
    description:
      "Paviliun kubah toska di atas kolam teratai, sakura lavender, dan bingkai cermin toska bertepi emas.",
    minTier: "lite",
    supports3d: true,
    palettePreview: {
      bg: "#F8F5FA",
      surface: "#FFFDFE",
      accent: "#2E6F7E",
      ink: "#2F293B",
    },
    desktopPanel: kitDesktopPanel(SERENADE_LOTUS_KIT),
    Component: SerenadeLotusThemeRenderer,
  },
  "sylvan-mist": {
    id: "sylvan-mist",
    name: "Sylvan Mist",
    description:
      "Hutan pinus berkabut dengan burung merak, pakis, magnolia putih, dan bingkai cermin hijau hutan bertepi emas.",
    minTier: "lite",
    supports3d: true,
    palettePreview: {
      bg: "#F4F7F4",
      surface: "#FCFDFB",
      accent: "#244F44",
      ink: "#1E2E28",
    },
    desktopPanel: kitDesktopPanel(SYLVAN_MIST_KIT),
    Component: SylvanMistThemeRenderer,
  },
  "lumiere-royale": {
    id: "lumiere-royale",
    name: "Lumière Royale",
    description:
      "Ballroom gading dengan lampu kristal, gapura pualam, mawar dusty rose, dan bingkai cermin emas barok.",
    minTier: "lite",
    supports3d: true,
    palettePreview: {
      bg: "#FAF6F0",
      surface: "#FFFCF8",
      accent: "#C99E4E",
      ink: "#3A2D28",
    },
    desktopPanel: kitDesktopPanel(LUMIERE_ROYALE_KIT),
    Component: LumiereRoyaleThemeRenderer,
  },
  "celestia-frost": {
    id: "celestia-frost",
    name: "Celestia Frost",
    description:
      "Taman kristal es bersalju dengan lengkungan kaca, mawar putih, hydrangea biru-pink, bingkai cermin perak, dan hujan salju.",
    minTier: "pro",
    supports3d: true,
    palettePreview: {
      bg: "#F5F7FC",
      surface: "#FFFFFF",
      accent: "#A9C2E3",
      ink: "#242B3D",
    },
    desktopPanel: kitDesktopPanel(CELESTIA_FROST_KIT),
    Component: CelestiaFrostThemeRenderer,
  },
  "amethyst-dusk": {
    id: "amethyst-dusk",
    name: "Amethyst Dusk",
    description:
      "Taman senja ungu dengan wisteria, jembatan batu, gazebo, mawar mauve, lentera terbang, dan kunang-kunang.",
    minTier: "pro",
    supports3d: true,
    palettePreview: {
      bg: "#F6F1FA",
      surface: "#FFFFFF",
      accent: "#7E5AA6",
      ink: "#2C1E3E",
    },
    desktopPanel: kitDesktopPanel(AMETHYST_DUSK_KIT),
    Component: AmethystDuskThemeRenderer,
  },
  "nocturne-royal": {
    id: "nocturne-royal",
    name: "Nocturne Royal",
    description:
      "Tema gelap: balkon pualam di bawah bulan sabit, lentera emas, danau malam, mawar burgundy, dan bintang jatuh.",
    minTier: "pro",
    supports3d: true,
    palettePreview: {
      bg: "#0F172E",
      surface: "#1A2747",
      accent: "#E8C170",
      ink: "#F6F2E9",
    },
    desktopPanel: kitDesktopPanel(NOCTURNE_ROYAL_KIT),
    Component: NocturneRoyalThemeRenderer,
  },
  "borealis-vow": {
    id: "borealis-vow",
    name: "Borealis Vow",
    description:
      "Tema gelap: aurora hijau-ungu yang mengalun di atas danau beku, gazebo kaca, lentera, mawar, dan anggrek.",
    minTier: "pro",
    supports3d: true,
    palettePreview: {
      bg: "#0B132B",
      surface: "#16234A",
      accent: "#52E0B5",
      ink: "#F4F7FC",
    },
    desktopPanel: kitDesktopPanel(BOREALIS_VOW_KIT),
    Component: BorealisVowThemeRenderer,
  },
  "blue-moon": {
    id: "blue-moon",
    name: "Blue Moon",
    description:
      "Tema gelap: bulan purnama biru di atas danau, tirai bunga biru, mawar & hydrangea, dan kupu-kupu bercahaya.",
    minTier: "pro",
    supports3d: true,
    palettePreview: {
      bg: "#071436",
      surface: "#0F2456",
      accent: "#7CE6FF",
      ink: "#F4FAFF",
    },
    desktopPanel: kitDesktopPanel(BLUE_MOON_KIT),
    Component: BlueMoonThemeRenderer,
  },
  "terra-relief": {
    id: "terra-relief",
    name: "Terra Relief",
    description:
      "Relief plester krem bergaya taman zen: awan berukir, gunung, jembatan batu, pinus, dan kelopak plum berguguran.",
    minTier: "pro",
    supports3d: true,
    palettePreview: {
      bg: "#F4EFE6",
      surface: "#FBF8F2",
      accent: "#B68F52",
      ink: "#362E26",
    },
    desktopPanel: kitDesktopPanel(TERRA_RELIEF_KIT),
    Component: TerraReliefThemeRenderer,
  },
  "autumn-mist": {
    id: "autumn-mist",
    name: "Autumn Mist",
    description:
      "Lukisan cat air oriental musim gugur: maple dan ginkgo, gunung berkabut, paviliun danau, dan daun maple berguguran.",
    minTier: "pro",
    supports3d: true,
    palettePreview: {
      bg: "#F5EFE4",
      surface: "#FBF8F2",
      accent: "#A83B2D",
      ink: "#2B2522",
    },
    desktopPanel: kitDesktopPanel(AUTUMN_MIST_KIT),
    Component: AutumnMistThemeRenderer,
  },
  "zen-harmony": {
    id: "zen-harmony",
    name: "Zen Harmony",
    description:
      "Lukisan cat air zen bernuansa lavender: bunga plum, pinus, bulan emas, kolam koi, dan butiran cahaya yang melayang.",
    minTier: "pro",
    supports3d: true,
    palettePreview: {
      bg: "#F6F2EE",
      surface: "#FCFAF8",
      accent: "#6E637B",
      ink: "#332C38",
    },
    desktopPanel: kitDesktopPanel(ZEN_HARMONY_KIT),
    Component: ZenHarmonyThemeRenderer,
  },
  "keraton-kencana": {
    id: "keraton-kencana",
    name: "Keraton Kencana",
    description:
      "Adat Jawa: gapura kayu berukir emas, lampu gantung, untaian melati, sedap malam, dan anggrek krem.",
    minTier: "gold",
    supports3d: true,
    palettePreview: {
      bg: "#F7F1E5",
      surface: "#FFFBF2",
      accent: "#9A7430",
      ink: "#2C1D15",
    },
    desktopPanel: kitDesktopPanel(KERATON_KENCANA_KIT),
    Component: KeratonKencanaThemeRenderer,
  },
  "gigi-balang": {
    id: "gigi-balang",
    name: "Gigi Balang",
    description:
      "Adat Betawi: rumah panggung hijau berlisplang gigi balang emas, lampu gantung, mawar merah, dan melati putih.",
    minTier: "gold",
    supports3d: true,
    palettePreview: {
      bg: "#FAF6EC",
      surface: "#FFFDF7",
      accent: "#1D5E46",
      ink: "#1E2B24",
    },
    desktopPanel: kitDesktopPanel(GIGI_BALANG_KIT),
    Component: GigiBalangThemeRenderer,
  },
  "bundo-suntiang": {
    id: "bundo-suntiang",
    name: "Bundo Suntiang",
    description:
      "Adat Minang: gapura rumah gadang berukir marun dan emas, mahkota suntiang, serta mawar marun dan krem.",
    minTier: "gold",
    supports3d: true,
    palettePreview: {
      bg: "#FAF3E8",
      surface: "#FFFBF4",
      accent: "#7E1922",
      ink: "#2B1618",
    },
    desktopPanel: kitDesktopPanel(BUNDO_SUNTIANG_KIT),
    Component: BundoSuntiangThemeRenderer,
  },
  "ulos-toba": {
    id: "ulos-toba",
    name: "Ulos Toba",
    description:
      "Adat Batak: gapura gorga merah-hitam-emas, danau Toba berkabut, mawar marun, dan lily putih.",
    minTier: "gold",
    supports3d: true,
    palettePreview: {
      bg: "#F8F4EC",
      surface: "#FFFCF6",
      accent: "#8B2323",
      ink: "#241D1B",
    },
    desktopPanel: kitDesktopPanel(ULOS_TOBA_KIT),
    Component: UlosTobaThemeRenderer,
  },
  "puri-kamboja": {
    id: "puri-kamboja",
    name: "Puri Kamboja",
    description:
      "Adat Bali: gapura puri bata merah berukir emas, lentera batu, daun palem, dan bunga kamboja.",
    minTier: "gold",
    supports3d: true,
    palettePreview: {
      bg: "#FAF4EA",
      surface: "#FFFBF3",
      accent: "#8E3426",
      ink: "#2E221B",
    },
    desktopPanel: kitDesktopPanel(PURI_KAMBOJA_KIT),
    Component: PuriKambojaThemeRenderer,
  },
  "siger-parahyangan": {
    id: "siger-parahyangan",
    name: "Siger Parahyangan",
    description:
      "Adat Sunda: gapura ukir bermahkota siger, untaian melati, mega mendung, dan bukit Parahyangan berkabut.",
    minTier: "gold",
    supports3d: true,
    palettePreview: {
      bg: "#F8F7F4",
      surface: "#FDFDFB",
      accent: "#4F6B60",
      ink: "#28332E",
    },
    desktopPanel: kitDesktopPanel(SIGER_PARAHYANGAN_KIT),
    Component: SigerParahyanganThemeRenderer,
  },
  "songket-sriwijaya": {
    id: "songket-sriwijaya",
    name: "Songket Sriwijaya",
    description:
      "Adat Palembang: gapura marun berukir emas bermotif songket, lentera gantung, dan teratai di tepi Sungai Musi.",
    minTier: "gold",
    supports3d: true,
    palettePreview: {
      bg: "#FBF5EC",
      surface: "#FFFBF4",
      accent: "#8C1D3A",
      ink: "#2C141E",
    },
    desktopPanel: kitDesktopPanel(SONGKET_SRIWIJAYA_KIT),
    Component: SongketSriwijayaThemeRenderer,
  },
  "balla-kencana": {
    id: "balla-kencana",
    name: "Balla Kencana",
    description:
      "Adat Bugis-Makassar: gapura rumah panggung toska berukir emas, perahu pinisi, anggrek ungu, dan mawar putih.",
    minTier: "gold",
    supports3d: true,
    palettePreview: {
      bg: "#FAF6EE",
      surface: "#FFFCF5",
      accent: "#165A68",
      ink: "#1B2A30",
    },
    desktopPanel: kitDesktopPanel(BALLA_KENCANA_KIT),
    Component: BallaKencanaThemeRenderer,
  },
  "pinto-aceh": {
    id: "pinto-aceh",
    name: "Pinto Aceh Kencana",
    description:
      "Adat Aceh: gapura hitam-hijau berukir emas bermotif pintu Aceh, lentera, masjid kubah putih, melati dan cempaka.",
    minTier: "gold",
    supports3d: true,
    palettePreview: {
      bg: "#FAF6EE",
      surface: "#FFFCF5",
      accent: "#1B5E4B",
      ink: "#1A1D20",
    },
    desktopPanel: kitDesktopPanel(PINTO_ACEH_KIT),
    Component: PintoAcehThemeRenderer,
  },
  "siger-tapis": {
    id: "siger-tapis",
    name: "Siger Tapis Kencana",
    description:
      "Adat Lampung: gapura kayu bermotif tapis emas, mahkota siger, lentera, krisan emas, dan mawar krem.",
    minTier: "gold",
    supports3d: true,
    palettePreview: {
      bg: "#FAF4E8",
      surface: "#FFFBF2",
      accent: "#8E3E24",
      ink: "#261811",
    },
    desktopPanel: kitDesktopPanel(SIGER_TAPIS_KIT),
    Component: SigerTapisThemeRenderer,
  },
  "monochrome-atelier": {
    id: "monochrome-atelier",
    name: "Monochrome Atelier",
    description:
      "Minimalis monokrom: dinding taupe dengan bayangan daun, plakat oval putih, dan bunga mawar putih bergaya editorial.",
    minTier: "pro",
    supports3d: true,
    category: "minimalis",
    palettePreview: {
      bg: "#F4F2EF",
      surface: "#FBFAF8",
      accent: "#8C857B",
      ink: "#262422",
    },
    desktopPanel: kitDesktopPanel(MONOCHROME_ATELIER_KIT),
    Component: MonochromeAtelierThemeRenderer,
  },
  "sable-and-sand": {
    id: "sable-and-sand",
    name: "Sable & Sand",
    description:
      "Minimalis earth-tone hangat: dinding plester pasir, bayangan daun zaitun, dan kartu cokelat tua berbingkai garis tipis.",
    minTier: "pro",
    supports3d: true,
    category: "minimalis",
    palettePreview: {
      bg: "#F2EAE0",
      surface: "#FAF5EC",
      accent: "#595B4E",
      ink: "#4A423A",
    },
    desktopPanel: kitDesktopPanel(SABLE_AND_SAND_KIT),
    Component: SableAndSandThemeRenderer,
  },
  "sage-and-shadow": {
    id: "sage-and-shadow",
    name: "Sage & Shadow",
    description:
      "Minimalis botani sage: bayangan daun di dinding hijau lembut, kartu kubah putih, dan nuansa arsitektural yang tenang.",
    minTier: "pro",
    supports3d: true,
    category: "minimalis",
    palettePreview: {
      bg: "#F6F7F4",
      surface: "#FCFDFB",
      accent: "#6B7A6A",
      ink: "#3A403A",
    },
    desktopPanel: kitDesktopPanel(SAGE_AND_SHADOW_KIT),
    Component: SageAndShadowThemeRenderer,
  },
  "slate-and-silver": {
    id: "slate-and-silver",
    name: "Slate & Silver",
    description:
      "Minimalis monokrom dingin: dinding slate dengan bayangan daun palem dan kartu putih berlengkung seperempat busur.",
    minTier: "pro",
    supports3d: true,
    category: "minimalis",
    palettePreview: {
      bg: "#F2F2F2",
      surface: "#FAFAFA",
      accent: "#7A7F85",
      ink: "#343638",
    },
    desktopPanel: kitDesktopPanel(SLATE_AND_SILVER_KIT),
    Component: SlateAndSilverThemeRenderer,
  },
  "mauve-noir": {
    id: "mauve-noir",
    name: "Mauve Noir",
    description:
      "Minimalis editorial dusty-rose dan arang: sampul sakura buram, kartu putih berlengkung sudut, dan latar mauve hangat.",
    minTier: "pro",
    supports3d: true,
    category: "minimalis",
    palettePreview: {
      bg: "#F5ECEB",
      surface: "#FBF5F4",
      accent: "#C49A96",
      ink: "#2A2829",
    },
    desktopPanel: kitDesktopPanel(MAUVE_NOIR_KIT),
    Component: MauveNoirThemeRenderer,
  },
  "noir-and-petal": {
    id: "noir-and-petal",
    name: "Noir & Petal",
    description:
      "Minimalis gelap bergaya high-fashion: latar arang, bingkai garis perak tipis, dan mawar peach berkabut di sudut.",
    minTier: "pro",
    supports3d: true,
    category: "minimalis",
    palettePreview: {
      bg: "#1E1E1E",
      surface: "#262626",
      accent: "#E8CFC2",
      ink: "#F5F5F5",
    },
    desktopPanel: kitDesktopPanel(NOIR_AND_PETAL_KIT),
    Component: NoirAndPetalThemeRenderer,
  },
};

/** Tema paket Lite sekaligus cadangan bila theme_id tidak dikenal. */
export const LITE_FALLBACK_THEME_ID = "jardin-ivoire";

export const THEME_LIST: ReadonlyArray<ThemeDefinition> = Object.values(THEME_REGISTRY);

export function getThemeDefinition(themeId: string): ThemeDefinition {
  const found = THEME_REGISTRY[themeId];
  if (found) return found;
  return THEME_REGISTRY[LITE_FALLBACK_THEME_ID]!;
}
