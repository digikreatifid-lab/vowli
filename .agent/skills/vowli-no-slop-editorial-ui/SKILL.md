---
name: vowli-no-slop-editorial-ui
description: >-
  Enforces Vowli Invitation's editorial design language, dual typography system (editorial serif for invitations vs
  precision sans-serif for Studio Builder/Dashboard), scoped --theme-* CSS custom properties, WCAG AA contrast,
  mobile-first spacing, and strict bans on AI-slop copy and generic neon-gradient layouts. Use this skill whenever
  designing or modifying UI components, landing pages, dashboards, the 9-tab builder, wedding themes, or syncing
  views with Figma.
---

# Vowli Editorial UI & Anti-AI Slop Design System

Vowli memadukan dua karakter visual yang sengaja dibedakan secara tegas: **keanggunan kertas undangan cetak kelas butik** untuk halaman tamu dan *landing showcase*, serta **ketajaman alat kerja studio bersih** untuk *Dashboard*, *Builder 9-Tab*, *Reseller*, dan *Admin*.

---

## 1. Sistem Tipografi Ganda (Jangan Dicampur Sembarangan)

Muat font melalui `next/font/google` dengan `display: "swap"` dan subset `"latin"` agar bebas *layout shift* (CLS):

1. **Undangan Publik (`src/themes/`) & Editorial Display Landing**:
   - **Heading / Nama Mempelai (`--theme-font-display`)**: Serif editorial berkarakter tinggi seperti *Cormorant Garamond*, *Playfair Display*, atau *Instrument Serif* (ukuran kontras dengan *tracking* terkontrol).
   - **Isi / Detail Acara (`--theme-font-body`)**: Sans-serif humanis bersih seperti *Plus Jakarta Sans* atau *DM Sans*.
   - **Angka Penting (Countdown, Nomor Rekening)**: Wajib memakai `font-variant-numeric: tabular-nums` atau font monospace rapi untuk nomor rekening agar mudah disalin/dibaca.
2. **Studio Builder, Dashboard, Reseller & Admin (`src/app/dashboard`, `/builder`, `/reseller`, `/admin`)**:
   - Gunakan sans-serif fungsional tunggal (*Plus Jakarta Sans* atau *Inter*) dengan hierarki ukuran padat (`11px`–`16px`), label tegas, dan `tabular-nums` pada harga Rupiah, kuota WO, counter `X / 15 Foto`, serta KPI Pax RSVP.

---

## 2. Kontrak Token CSS `--theme-*` (Terisolasi di Root Tema)

Seluruh warna, permukaan, dan radius tema undangan **wajib** dikendalikan melalui variabel CSS yang di-*scope* pada `.inv-root[data-theme="<theme_id>"]` (atau *inline style* pada elemen root `ThemeRenderer`), **bukan** pada `:root` global aplikasi agar tidak pernah mencemari UI Studio Builder:

```css
.inv-root[data-theme="sky-blue-palace-3d"] {
  --theme-bg: #F6F9FC;
  --theme-surface: #FFFFFF;
  --theme-band-bg: #EAF1F8;
  --theme-band-ink: #10243E;
  --theme-ink: #10243E;
  --theme-muted: #4A627D;
  --theme-accent: #1E4E79;
  --theme-border: #D5E2EE;
  --theme-btn-bg: #10243E;
  --theme-btn-fg: #FFFFFF;
  --theme-radius: 18px;
  --theme-font-display: var(--font-cormorant), Georgia, serif;
  --theme-font-body: var(--font-jakarta), sans-serif;
}
```

- **Kesesuaian Figma (`figma-generate-design`)**: Saat mengekspor atau membangun layar ke Figma, petakan setiap token `--theme-*` dan permukaan netral Builder (`#F4F6F9` canvas, `#FFFFFF` card, `#0F172A` primary ink, `#64748B` muted, `#E2E8F0` border) langsung ke Figma Variables dan komponen reusable—jangan menggunakan nilai hex acak tanpa token.

---

## 3. Larangan Keras Desain Generik (Visual Anti-Slop)

1. **DILARANG menggunakan gradien neon/ungu/magenta/cyan** khas template AI SaaS pada latar belakang, teks judul (`bg-clip-text`), maupun bingkai kartu.
2. **DILARANG menumpuk kartu di dalam kartu hingga >2 lapis** (*box-in-box clutter*). Gunakan pembatas garis halus (`1px solid`), perbedaan warna band lembut (`--theme-band-bg`), dan ruang napas vertikal (`py-8` s/d `py-14`) untuk memisahkan seksi.
3. **DILARANG menaruh ikon kilau bintang AI (`✨`, `🚀`, `🔥`)** pada tombol utama, judul fitur, atau badge harga. Gunakan indikator tipografi bersih atau ikon vektor garis (`stroke-width: 1.75`–`2`).
4. **DILARANG memakai teks kontras rendah** (seperti abu-abu pucat di atas krem atau emas muda di atas putih). Seluruh teks bodi wajib memenuhi rasio kontras **WCAG AA `>= 4.5:1`** dan teks besar / kontrol UI minimal **`>= 3:1`**.

---

## 4. Larangan Keras Bahasa Klise (Copywriting Anti-Slop)

Jangan pernah menulis kata atau frasa klise berikut pada Landing Page, Dashboard, Builder, dokumentasi, maupun komentar kode:

| DILARANG KERAS | GANTI DENGAN KALIMAT TAJAM & SPESIFIK |
| :--- | :--- |
| *"Platform revolusioner / game-changer"* | *"Susun undangan dalam 5 menit, bayar QRIS, langsung aktif 1 tahun."* |
| *"Menciptakan pengalaman tak terlupakan"* | *"Tampilan 3D ringan 60fps di browser WhatsApp ponsel tamu."* |
| *"Memberdayakan ekosistem WO secara sinergis"* | *"Kelola undangan klien dengan brand WO sendiri lewat sistem kuota."* |
| *"Solusi digital terdepan yang seamless"* | *"Aktivasi otomatis tanpa antre admin 1×24 jam."* |

---

## 5. Standar Tata Letak Mobile-First (`360px` Baseline)

1. **Undangan Publik (`/[slug]`)**:
   - Dirancang sebagai kolom mobile-first (`max-width: 430px` terpusat pada layar desktop dengan latar panggung editorial tenang di kiri-kanan).
   - *Sticky Bottom Navigation* (`Mempelai · Acara · Galeri · Gift · RSVP`) mengambang rapi di bagian bawah dengan ruang aman `pb-24` pada seksi penutup agar tidak menutupi *footer* atau tombol salin.
2. **Studio Builder (`/builder/[id]`)**:
   - Desktop (`lg:grid-cols-12`): 7 kolom kiri untuk kontrol 9-Tab + 5 kolom kanan untuk bingkai pratinjau ponsel *sticky*.
   - Mobile (`< 1024px`): Navigasi tab horizontal *scrollable* tanpa *scrollbar* kasar (`no-scrollbar`), input berjarak nyaman (tinggi sentuh minimal `40px`–`44px`), dan tombol cepat **Lihat Preview** untuk berpindah ke pratinjau layar penuh tanpa kehilangan *state*.

---

## 6. Checklist Verifikasi

- [ ] Seluruh tema di `src/themes/` menggunakan variabel `--theme-*` pada kontainer tema, bukan warna *hardcoded* yang bocor ke global.
- [ ] Kontras warna teks dan tombol pada seluruh tema lulus standar WCAG AA (`>= 4.5:1`).
- [ ] Tidak ada satu pun kata dari daftar terlarang *AI slop* maupun gradien ungu/neon di kode UI.
- [ ] Tampilan diuji rapi tanpa *horizontal overflow* pada lebar layar `360×740`.
