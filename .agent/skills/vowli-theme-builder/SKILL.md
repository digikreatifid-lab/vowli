---
name: vowli-theme-builder
description: Menambah atau memoles tema undangan Vowli v3.0 (folder VOWLI INVITATION): renderer, registry, migrasi seed, aset, lalu cek HP 360x740 + tsc/test/build.
---

# Vowli Theme Builder (Vowli Invitation v3.0)

Pakai skill ini setiap kali membuat tema undangan baru atau memperbaiki tampilan tema di proyek Vowli v3.0 (Next 15 + React 19 + R3F, aturan di `GEMINI.md`). Baca juga `.agent/skills/vowli-theme-engine-contract`, `vowli-3d-r3f-motion` dan `vowli-no-slop-editorial-ui`.

## Aturan yang tidak boleh dilanggar

- Tema hanya menerima `ThemeRendererProps` (`src/themes/types.ts`) dan hanya membaca `content_json`.
- Tema tidak mengimpor dari builder, `lib/supabase`, `lib/payments`, `lib/r2`. Tema tidak saling impor; yang dipakai bersama ada di `src/themes/shared/`.
- Warna lewat variabel `--theme-*` yang di-scope ke root tema.
- Gate fitur (RSVP, watermark, footer Lite/Pro/White-Label) datang dari props (`mode`, `rsvpEnabled`, `footerBrand`). Tema tidak membaca status/tier sendiri.
- Copy tanpa klise marketing (lihat skill no-slop). Teks UI dalam Bahasa Indonesia.

## Menambah tema baru

1. **Pilih basis.** Tema bergaya couture (sampul foto penuh / medali oval, adegan ilustrasi) pakai `shared/CoutureThemeStage.tsx`: tambah varian di `CoutureThemeVariant` + entri `COUTURE_SPECS`. Tema 3D/peony pakai `shared/InvitationCanvasView.tsx`. Hanya buat stage baru bila tata letaknya benar-benar berbeda.
2. **Renderer** `src/themes/<id>/ThemeRenderer.tsx`: objek `*_VARS` berisi `--theme-bg, surface, band-bg, band-ink, ink, muted, accent, border, btn-bg, btn-fg, radius`, lalu render stage dengan `variant` + `themeVars`. Contoh: `moon-navy/ThemeRenderer.tsx`.
3. **Registry** `src/themes/registry.ts`: `id, name, description` (1 kalimat konkret: warna + ornamen), `minTier` (`lite`/`pro`), `supports3d`, `palettePreview {bg, surface, accent, ink}`, `Component`.
4. **Database**: migrasi baru `supabase/migrations/<YYYYMMDDhhmmss>_seed_<id>_theme.sql` (`insert into themes ... on conflict do nothing`). Jangan edit migrasi lama.
5. **Aset** di `public/images/demo/`: WebP, adegan ≤ 260 KB, ornamen ≤ 90 KB.
   - Ornamen/buket yang ditumpuk di atas latar **harus RGBA transparan**. JPEG/WebP berlatar putih akan tampak sebagai kotak putih, dan `mix-blend-mode` tidak menolong bila induknya beranimasi transform.
   - Ubah putih jadi alpha dengan rumus color-to-alpha: `a = max(255-r, 255-g, 255-b)/255`, warna `= 255 - (255-c)/a`. Lalu pangkas margin transparan dan perkecil ke lebar sekitar 640 px.
6. Kalau ada data demo atau tema bawaan yang berubah, cek `src/lib/constants.ts` (`DEFAULT_THEME_ID`) dan demo `citra-dimas` di `src/lib/invitations/public.ts`.

## Daftar cek tampilan (wajib sebelum lapor)

Buka `/citra-dimas?theme=<id>` (demo bawaan tanpa Supabase) di viewport **360×740**. Ambil screenshot sampul, klik "Buka Undangan", gulir sampai bawah agar animasi reveal jalan, lalu ambil screenshot full-page. Simpan di `qa-tema/`. Cek hal-hal berikut:

- Sampul menutup layar penuh, tanpa strip warna di bawah. Gunakan `min-h-[max(680px,100svh)]` di halaman publik dan `min-h-[680px]` di mode `builder` (100svh mengikuti jendela browser, bukan bingkai ponsel).
- Tidak ada gambar berkotak putih.
- Semua tanggal konsisten: sampul, Save the Date, dan tiap acara.
- Grid galeri 2 kolom tanpa slot kosong. Foto pertama lebar bila ada 3 foto atau lebih, dan foto terakhir yang sendirian juga dibuat lebar.
- Kontras teks minimal WCAG AA. Tombol utama terbaca.
- Konsol tanpa error halaman dan tanpa hydration mismatch. Nilai float di SVG dibulatkan.
- `prefers-reduced-motion` dan HP lemah (`deviceMemory ≤ 3`) mematikan animasi berat.

## Verifikasi kode

Jalankan di komputer pemilik (Remote Control, folder `C:\Users\fkaus\Downloads\VOWLI INVITATION`):

```bash
npx tsc --noEmit
npm test
npm run build
```

Ketiganya wajib lolos. Berhenti setelah satu tema selesai, kirim screenshot sebelum/sesudah, dan tunggu persetujuan pemilik sebelum tema berikutnya.

## Masalah lama yang sudah diketahui (bukan bagian tema)

- File lagu bawaan `public/audio/bgm/*.mp3` belum ada, sehingga muncul 404 dan musik preset tidak berbunyi.
- `favicon.ico` dan `metadataBase` belum diatur.
