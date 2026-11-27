---
name: vowli-theme-engine-contract
description: >-
  Enforces Vowli Invitation's strict separation between the 9-Tab Studio Builder and the Theme Engine in src/themes/,
  the 10-section InvitationContentJSON contract, iOS Safari & Android Chrome compliant 1x1px YouTube BGM IFrame Player
  API autoplay on cover open, 16:9 and 9:16 YouTube video embeds, dynamic SSR Open Graph metadata, Google Calendar
  links, and sticky bottom navigation. Use this skill whenever creating or updating themes in src/themes/, invitation
  JSON schemas, BGM audio hooks, or /[slug] and /preview/[slug] rendering.
---

# Vowli Theme Engine Contract, YouTube BGM 1×1 API & 10-Section Schema

Arsitektur Theme Engine Vowli menjamin penambahan puluhan tema baru di `src/themes/<theme_id>/` **tidak pernah membutuhkan perubahan skema database maupun logika Studio Builder**.

---

## 1. Kontrak `InvitationContentJSON` (10 Seksi)

Definisi tipe tunggal berada di `src/types/invitation.ts` dan divalidasi dengan `invitationContentSchema` di `src/lib/validators.ts` (dikunci dengan *compile-time type assertion* agar `tsc --noEmit` langsung gagal bila tidak sinkron):

```json
{
  "theme_id": "blue-moon",
  "timezone": "WIB",
  "motion_enabled": true,
  "couple_order": "bride_first",
  "hero_date": "2026-12-28",
  "meta": {
    "og_title": "Undangan Pernikahan Wulan & Brian",
    "og_description": "Dengan memohon rahmat Tuhan, kami mengundang Anda menghadiri hari bahagia kami."
  },
  "bgm": {
    "enabled": true,
    "source": "youtube",
    "preset": null,
    "custom_mp3_url": null,
    "youtube_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "youtube_id": "dQw4w9WgXcQ",
    "start_seconds": 15
  },
  "sections": {
    "quote": true,
    "brideGroom": true,
    "events": true,
    "liveStreaming": true,
    "loveStory": true,
    "gallery": true,
    "gift": true,
    "rsvp": true
  },
  "cover": {
    "label_top": "THE WEDDING OF",
    "button_text": "Buka Undangan",
    "photo_url": null
  },
  "quote": {
    "religion": "islam",
    "text": "...",
    "ref": "( QS. Ar-Rum ayat 21 )",
    "photo_url": null
  },
  "couple": {
    "bride": { "nick": "Wulan", "full": "...", "parents": "...", "ig": "@...", "photo_url": null },
    "groom": { "nick": "Brian", "full": "...", "parents": "...", "ig": "@...", "photo_url": null }
  },
  "turut_mengundang": { "enabled": false, "text": "..." },
  "events": [
    {
      "id": "akad",
      "enabled": true,
      "title": "Akad Nikah",
      "date": "2026-12-21",
      "time": "09:00 - Selesai",
      "venue": "...",
      "address": "...",
      "maps_url": "https://maps.google.com/..."
    }
  ],
  "live_streaming": { "enabled": true, "url": "https://youtube.com/live/..." },
  "love_story": {
    "photo_url": null,
    "photo_aspect": "landscape",
    "chapters": [{ "title": "AWAL BERTEMU", "body": "..." }]
  },
  "gallery": {
    "photos": [],
    "youtube_url": null,
    "video_aspect": "16:9"
  },
  "gifts": {
    "banks": [{ "bank": "BCA", "holder": "...", "number": "..." }],
    "physical_kado": { "enabled": true, "name": "...", "address": "..." },
    "personal_qris": { "enabled": false, "image_url": null }
  },
  "closing": { "photo_url": null, "text": "..." }
}
```

- Gunakan fungsi `parseInvitationContent(raw)` yang menggabungkan nilai *default* aman sebelum validasi Zod agar draf parsial selalu ter-render tanpa *runtime crash*.

---

## 2. Aturan Isolasi Komponen `ThemeRenderer`

Setiap tema di `src/themes/<theme_id>/ThemeRenderer.tsx` wajib mematuhi kontrak berikut:

1. **Hanya Menerima `ThemeRendererProps`**:
   - `content: InvitationContentJSON`
   - `guestName: string` (hasil sanitasi query `?to=`, default `"Tamu Undangan"`)
   - `mode: "public" | "preview" | "builder"`
   - `rsvpEnabled: boolean` (bernilai `true` **hanya** pada `mode === "public"` saat undangan `active` dan `content.sections.rsvp === true`)
   - `initialRsvps` / handler submit RSVP yang disuntikkan dari luar, serta `footerBrand` (`"lite_vowli"` | `"none"` | `{ brandName, contact }` untuk *White-Label* WO).
2. **DILARANG Mengimpor Modul Luar**: Tema tidak boleh mengimpor Supabase, R2, Payment, maupun state internal Studio Builder. Primitif bersama antar-tema ditempatkan di `src/themes/shared/`.
3. **10 Seksi & Urutan Mempelai**:
   - Seksi 0 (*Cover Gate*), Seksi 1 (*Hero*), dan Seksi 10 (*Closing & Footer*) selalu aktif; Seksi 2 s/d 9 patuh pada flag `content.sections.*`.
   - `content.couple_order` (`"bride_first"` vs `"groom_first"`) wajib membalik urutan nama panggilan dan kartu profil mempelai secara konsisten di Sampul, Hero, Seksi 3, dan Penutup.

---

## 3. YouTube BGM Autoplay (`1px × 1px`, iOS Safari & Chrome Mobile)

Kebijakan autoplay pada iOS Safari, Chrome Android, dan WhatsApp WebView akan **memblokir audio** bila `<iframe>` disembunyikan dengan `display: none` atau `visibility: hidden`, atau bila `playVideo()` dipanggil di luar *user gesture* langsung.

Patuhi implementasi wajib berikut pada `src/themes/shared/useBgm.ts`:

1. **Ukuran & Posisi IFrame `1px × 1px`**:
   ```css
   .vowli-yt-bgm-host {
     position: fixed;
     left: 0;
     bottom: 0;
     width: 1px;
     height: 1px;
     opacity: 0;
     pointer-events: none;
     overflow: hidden;
     z-index: -1;
   }
   ```
   **DILARANG** memakai `display: none` atau `visibility: hidden`.
2. **Inisialisasi Awal & Pemicu Klik `"Buka Undangan"`**:
   - Muat skrip `https://www.youtube.com/iframe_api` dan siapkan instance `YT.Player` dengan `videoId: content.bgm.youtube_id` serta `playerVars: { autoplay: 0, controls: 0, playsinline: 1, start: content.bgm.start_seconds, rel: 0 }` saat layar Sampul tampil.
   - Tepat di dalam `onClick` handler sinkron tombol **Buka Undangan**, panggil:
     ```ts
     if (bgm.source === "youtube" && ytPlayerRef.current) {
       ytPlayerRef.current.seekTo(bgm.start_seconds || 0, true);
       ytPlayerRef.current.unMute?.();
       ytPlayerRef.current.playVideo();
     }
     ```
   - Untuk sumber `preset` (`/audio/bgm/<preset>.mp3`) atau `mp3` (URL R2), panggil `audioEl.play()` di dalam handler klik yang sama.
3. **Kontrol Mengambang**: Sediakan tombol mengambang Putar/Jeda BGM di pojok kanan bawah dan jeda otomatis saat `document.visibilityState === "hidden"` opsional bila video galeri sedang diputar.

---

## 4. Video Embed YouTube (`16:9` & `9:16` Shorts) & Utilitas Halaman Publik

1. **Ekstraksi Video ID 11 Karakter**:
   - Dukung format `youtube.com/watch?v=`, `youtu.be/`, `youtube.com/live/`, `youtube.com/shorts/`, dan `youtube.com/embed/` memakai regex tervalidasi `([A-Za-z0-9_-]{11})`.
   - Render menggunakan domain privasi `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`.
2. **Rasio Otomatis**:
   - Seksi **Live Streaming** selalu dirender `16:9` (`aspect-video`).
   - Seksi **Galeri & Film** mendukung `16:9` Cinema (`aspect-video`) dan `9:16` Shorts (`aspect-[9/16] max-w-[240px] mx-auto`). Di Builder, saat pengguna menempel URL yang mengandung `/shorts/`, `video_aspect` otomatis berpindah ke `"9:16"`.
3. **SSR Open Graph, Kalender & Sticky Bottom Nav**:
   - `generateMetadata` pada `/[slug]/page.tsx` me-render `og:title`, `og:description` (menyertakan sapaan `?to=` bila ada), dan `og:image` (foto sampul R2) di sisi server untuk pratinjau rapi di WhatsApp.
   - Setiap kartu acara menyediakan tombol **Google Maps** dan **Simpan Kalender** (`calendar.google.com/calendar/render?action=TEMPLATE...` dengan konversi zona waktu `WIB`/`WITA`/`WIT`).
   - *Sticky Bottom Navigation* menampilkan pintasan cepat ke seksi aktif (`Mempelai · Acara · Galeri · Gift · RSVP`).

---

## 5. Checklist Verifikasi

- [ ] Tidak ada file di `src/themes/` yang mengimpor modul `supabase`, `r2`, `payments`, atau `app/builder`.
- [ ] Kontainer YouTube BGM berukuran `1px × 1px` dengan `opacity: 0; pointer-events: none` (tanpa `display: none`) dan berbunyi saat klik **Buka Undangan**.
- [ ] Link YouTube `/shorts/` otomatis beralih dan ter-render dalam rasio vertikal `9:16`.
- [ ] Halaman `/[slug]` menghasilkan tag SSR `og:title`, `og:description`, dan `og:image`, sedangkan `/preview/[slug]` tidak menghasilkan `og:image`.
