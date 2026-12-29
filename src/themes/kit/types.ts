/**
 * Theme Kit — kontrak "tinggal isi aset".
 *
 * Satu tema kit = 1 objek `ThemeKit` (warna + slot aset + pilihan bentuk).
 * Seluruh tata letak, animasi, RSVP, hadiah, musik, dan navigasi ada di
 * `KitThemeStage`, jadi tema baru tidak perlu menulis komponen apa pun.
 *
 * Panduan lengkap: docs/PANDUAN_THEME_KIT.md
 */

/** Warna tombol solid (default & secondary). */
export interface KitButtonColors {
  bg: string;
  hover: string;
  text: string;
  textHover: string;
}

/** Warna tombol gradien (tombol utama: Buka Undangan, Kirim RSVP, Salin Rekening). */
export interface KitGradientButtonColors {
  from: string;
  to: string;
  hoverFrom: string;
  hoverTo: string;
  text: string;
  textHover: string;
}

export interface ThemeKitPalette {
  /** Judul seksi, nama mempelai, teks penting di latar terang. */
  heading: string;
  /** Teks isi di latar terang. */
  text: string;
  /** Teks sekunder (orang tua, alamat, keterangan). */
  muted: string;
  /** Aksen tulisan script & garis tipis (biasanya emas/champagne). */
  accent: string;
  /** Warna utama tema (ikon, badge, lingkar aktif). */
  primary: string;
  primaryLight: string;
  primaryHover: string;
  /** Latar seksi utama. Boleh semi-transparan (#RRGGBBAA) agar background.webp tembus. */
  bgPrimary: string;
  /** Latar seksi selang-seling. Boleh semi-transparan. */
  bgSecondary: string;
  /** Latar kartu (kutipan, love story, RSVP). */
  surface: string;
  /** Gradien seksi pita (Acara & RSVP): atas → bawah. */
  bandFrom: string;
  bandTo: string;
  /** Teks di atas seksi pita gradien & di atas foto sampul. */
  onBand: string;
  /** Garis bingkai foto & kartu. */
  borderDefault: string;
  borderSecondary: string;
  borderAccent: string;
  /** Scrim di atas gambar sampul & panel desktop: atas → bawah. */
  overlayFrom: string;
  overlayTo: string;
  buttonDefault: KitButtonColors;
  buttonSecondary: KitButtonColors;
  buttonGradient: KitGradientButtonColors;
}

/**
 * Slot aset. Semua path relatif ke /public. Isi `null` bila tidak dipakai.
 * Ukuran yang disarankan ada di docs/PANDUAN_THEME_KIT.md.
 */
export interface ThemeKitAssets {
  /** Latar halaman sampul "Buka Undangan" (potret 9:16). */
  cover: string | null;
  /** Latar seluruh halaman, tampil di balik seksi yang semi-transparan (potret). */
  background: string | null;
  /** Panel kiri di layar desktop/laptop (lanskap atau potret besar). */
  desktop: string | null;
  /** Latar kartu ATM di seksi Wedding Gift (rasio 1,6:1). */
  atmCard: string | null;
  /** Ornamen transparan (PNG/WebP RGBA) di bawah sampul, hero, dan penutup. */
  ornament: string | null;
  /** Ilustrasi hero setelah sampul dibuka & di dalam kartu acara (potret). */
  scene: string | null;
  /** (Opsional) Bingkai hias berlubang (mis. cermin oval) untuk foto utama & foto penutup. */
  photoFrame?: string | null;
  /** (Opsional) Topeng bentuk lubang foto (PNG/WebP beralpha, hanya seukuran lubang). Foto dipotong mengikuti bentuk bingkai. Dipakai bersama photoFrameWindow.shape. */
  photoMask?: string | null;
  /** (Opsional) Gambar chip kartu ATM (PNG/WebP transparan). Kosong = chip emas bawaan. */
  atmChip?: string | null;
  /** (Opsional) Ikon kado (SVG/PNG) di atas judul Wedding Gift. */
  giftIcon?: string | null;
  /** (Opsional) Gambar tanda "&" (transparan) di antara kedua mempelai. Kosong = huruf "&" biasa. */
  ampersand?: string | null;
}

/**
 * Posisi "jendela" kosong di dalam sebuah gambar (persen dari lebar/tinggi gambar).
 * Dipakai untuk plakat kosong di gambar sampul dan lubang oval di bingkai foto.
 */
export interface KitArtWindow {
  /** Rasio gambar asli: lebar / tinggi (mis. 1536/2752). */
  aspect: number;
  left: number;
  top: number;
  width: number;
  height: number;
  /** (Opsional, bingkai foto) Perbesaran gambar bingkai. Default 1.25. */
  zoom?: number;
  /** (Opsional, bingkai foto) Titik tengah vertikal yang ditampilkan, 0–1 dari tinggi gambar. Default 0.5. */
  focusY?: number;
  /** (Opsional, hero) Sudut lubang foto, mis. "14% / 7%" untuk plakat persegi. Default oval penuh. */
  radius?: string;
  /** (Opsional, dengan assets.photoMask) Letak & ukuran topeng bentuk di gambar bingkai, dalam persen. */
  shape?: { left: number; top: number; width: number; height: number };
  /** (Opsional, hero) Sembunyikan tulisan "The Wedding of" di atas bingkai bila ruangnya sempit. */
  hideLabel?: boolean;
}

/**
 * Bingkai besar untuk foto penutup. Lubang foto = left/top/width/height (persen gambar);
 * `mask` = topeng bentuk lubang (seukuran lubang) supaya bunga di gambar tetap berada di depan foto.
 */
export interface KitClosingFrame {
  src: string;
  /** Tanpa mask, lubang memakai `radius` (atau oval penuh). */
  mask?: string;
  /** Rasio gambar asli: lebar / tinggi. */
  aspect: number;
  left: number;
  top: number;
  width: number;
  height: number;
  radius?: string;
  /** Perbesaran gambar terhadap lebar layar, minimal 1. Pilih agar lubang foto 55–70% lebar layar. */
  zoom: number;
  /** Bagian atas gambar yang dibuang (persen tinggi gambar). */
  cropTop: number;
  /** Tepi bawah bingkai (persen tinggi gambar): teks penutup dimulai tepat di bawahnya. */
  frameBottom: number;
}

export interface KitFloraLayer {
  src: string;
  /** Posisi & ukuran di kanvas gambar cover (persen). Layer dipotong dari gambar cover itu sendiri. */
  stage: { left: number; top: number; width: number; height: number };
  /** Titik poros ayunan (pangkal cabang luar), mis. "0% 12%". */
  origin: string;
  /** Varian ayunan (durasi & fase berbeda agar tidak serempak). */
  sway: "a" | "b";
  /** Letak & ukuran di hero (CSS). Kosongkan bila hero sudah memuat gambar yang sama. */
  hero?: {
    width: string;
    top?: string;
    left?: string;
    right?: string;
    bottom?: string;
    /** Potong bagian atas layer (persen tinggi) agar tidak menabrak teks hero. */
    clipTop?: number;
  };
}

export interface KitLiving {
  flora: KitFloraLayer[];
  /** Posisi blok teks sampul (persen tinggi kanvas cover). Default top 33. */
  coverTextTop?: number;
  /** Judul tetap di atas (coverTextTop), kartu tamu + tombol buka dipindah ke bagian bawah cover. */
  coverSplit?: boolean;
  /** Warna tulisan sampul bila gambar cover gelap sedangkan seksi lain terang (heading/muted/accent). */
  coverInk?: { heading: string; muted: string; accent: string };
  /** Gambar bingkai berukir untuk kutipan: teks diletakkan di dalam lubang ovalnya. */
  quoteFrame?: { src: string; window: KitArtWindow };
}

export interface ThemeKit {
  id: string;
  palette: ThemeKitPalette;
  assets: ThemeKitAssets;
  /** Bentuk bingkai foto: oval (lonjong) atau arch (kubah). */
  frame: "oval" | "arch";
  /** Gaya sampul: kartu medali, foto penuh + kartu tamu, atau "plaque" (teks di plakat kosong gambar cover). */
  coverStyle: "medallion" | "fullbleed" | "plaque" | "open";
  /** Wajib bila coverStyle "plaque": letak plakat kosong di gambar cover. */
  coverPlaque?: KitArtWindow;
  /**
   * (Opsional) "Living flora": ranting/bunga sudut sebagai layer PNG/WebP transparan yang
   * mengayun seperti tertiup angin di sampul & hero, plus transisi buka sampul 3D, tilt 3D,
   * dan kilau metalik. Posisi layer di sampul = persen dari kanvas gambar cover (9:16).
   */
  living?: KitLiving;
  /** Wajib bila assets.photoFrame diisi: letak lubang foto di gambar bingkai. */
  photoFrameWindow?: KitArtWindow;
  /** Wajib untuk tema dengan photoFrame: bingkai besar di seksi penutup. */
  closingFrame?: KitClosingFrame;
  /**
   * (Opsional) Efek tambahan. `snow`: salju turun di seluruh layar (bukan di mode builder).
   * `tile` = gambar butiran salju transparan yang bisa diulang (512×512),
   * `still` = gambar salju diam untuk pengguna yang mematikan animasi.
   */
  effects?: {
    snow?: { tile: string; still: string | null };
    /**
     * Lentera terbang yang naik pelan + kunang-kunang berkedip (digambar CSS, tanpa gambar).
     * `glow` = warna cahaya lentera, `count` = jumlah lentera (default 14, HP lemah separuhnya).
     */
    lanterns?: { glow: string; count?: number; fireflies?: number };
    /**
     * Langit malam: bintang berkelip + sesekali bintang jatuh (digambar CSS, tanpa gambar).
     * `color` = warna bintang, `count` = jumlah bintang (default 40), `shooting` = jumlah bintang jatuh (default 2).
     */
    stars?: { color: string; count?: number; shooting?: number };
    /**
     * Aurora: pita cahaya lembut yang mengalun pelan di bagian atas layar (digambar CSS).
     * `colors` = 2–3 warna cahaya (mis. hijau mint + ungu).
     */
    aurora?: { colors: string[] };
    /**
     * Kupu-kupu bercahaya yang terbang pelan mengitari layar (digambar CSS).
     * `color` = warna cahaya sayap, `count` = jumlah kupu-kupu (default 6, HP lemah separuhnya).
     */
    butterflies?: { color: string; count?: number };
    /**
     * Kelopak bunga berguguran sambil berputar pelan (digambar CSS).
     * `colors` = warna kelopak (diambil bergantian), `count` = jumlah kelopak (default 14).
     */
    petals?: { colors: string[]; count?: number };
    /** Daun maple/ginkgo berguguran (bentuk daun bercabang). */
    leaves?: { colors: string[]; count?: number };
    /** Kabut tipis yang bergerak pelan di bagian bawah layar. */
    mist?: { color: string };
    /** Butiran cahaya keemasan yang melayang naik pelan. */
    motes?: { color: string; count?: number };
  };
  /** "dark" untuk tema bertema gelap (teks terang di latar gelap). Default terang. */
  tone?: "light" | "dark";
  /** Judul script di atas nama (mis. "The Wedding of"). */
  scriptTitle: string;
}

/** Path standar aset tema kit: /themes/<id>/<slot>.webp */
export function kitAssetPaths(themeId: string): ThemeKitAssets {
  const base = `/themes/${themeId}`;
  return {
    cover: `${base}/cover.webp`,
    background: `${base}/background.webp`,
    desktop: `${base}/desktop.webp`,
    atmCard: `${base}/atm-card.webp`,
    ornament: `${base}/ornament.webp`,
    scene: `${base}/scene.webp`,
  };
}

/** Data panel desktop untuk registry (dibaca halaman publik, bukan tema). */
export function kitDesktopPanel(kit: ThemeKit) {
  return {
    image: kit.assets.desktop,
    overlay: `linear-gradient(180deg, ${kit.palette.overlayFrom} 0%, ${kit.palette.overlayTo} 100%)`,
    accent: kit.palette.onBand,
  };
}
