# GEMINI.md — Vowli Invitation Engineering Rules (v3.0)

Dokumen ini mengunci aturan arsitektur, kualitas kode, performa Web 3D, desain editorial, dan keamanan anti-curang untuk **Vowli Invitation** (`vowli.art`) — platform SaaS undangan pernikahan digital *self-service* (B2C) dan *Reseller / Wedding Organizer White-Label* (B2B2C).

Jika ada perbedaan interpretasi, rujukan otoritatif tertinggi adalah `PRDVowliInvitationAntigravity.pdf` diikuti prototipe fungsional `undangan_builder_core.html`.

---

## 1. Tech Stack Terkunci

| Lapisan | Teknologi & Standar |
| :--- | :--- |
| **Framework** | Next.js (App Router), React, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) |
| **Styling** | Tailwind CSS + CSS Custom Properties `--theme-*` khusus cakupan tema undangan |
| **3D & Motion** | `@react-three/fiber` + `@react-three/drei` (hanya Landing Page & Katalog Tema, `ssr: false`, `frameloop="demand"`); CSS 3D Hardware-Accelerated + 2.5D Parallax (Halaman Publik `/[slug]`) |
| **Database & Auth** | Supabase (PostgreSQL + Auth + Row Level Security aktif di semua tabel + RPC `SECURITY DEFINER`) |
| **Object Storage** | Cloudflare R2 (S3-compatible Presigned `PUT`, *zero-egress*, prefix `invitations/<invitation_id>/`) |
| **Payment Gateway** | Midtrans / DOKU / TriPay Adapter — **QRIS default** (MDR 0,7%) + **Virtual Account** sekunder (biaya admin Rp4.440 dibebankan ke pembeli) |
| **Schema & Validasi** | Zod (`src/types/invitation.ts` + `src/lib/validators.ts` dikunci sinkron pada waktu kompilasi) |

---

## 2. Model Paket, Siklus Hidup 1 Tahun & Harga Server-Only

Seluruh perhitungan harga wajib dilakukan di server (`src/lib/constants.ts` / `src/lib/payments/pricing.ts`) menggunakan bilangan bulat Rupiah (`integer`). Nilai harga dari *client* wajib diabaikan.

- **Lite (`Rp49.000`)**: Aktif 365 hari, *watermark* `"Dibuat dengan Vowli"`, tema statis dasar, maks. 15 foto WebP, lagu bawaan, Generator WA & Buku Tamu terbuka pasca-bayar.
- **Pro (`Rp99.000`, promo `LAUNCH20`: `Rp79.000`)**: Aktif 365 hari, bebas *watermark*, seluruh tema premium + efek 3D/2.5D, maks. 15 foto WebP + video YouTube (`16:9` / `9:16`), BGM MP3 (`<= 5 MB`) atau YouTube, Generator WA 4 preset, moderasi RSVP + Export CSV (`Jumlah_Pax`).
- **Reseller / WO Kuota**: Paket `10 kuota Rp350.000` (`@Rp35.000`) & `25 kuota Rp650.000` (`@Rp26.000`), *White-Label* penuh (logo, nama brand, kontak WO), pemotongan 1 kuota atomik per undangan klien.
- **Order Bump Checkout (`+Rp49.000`)**: Buku Tamu Digital + QR Check-in unik per tamu untuk pemindaian panitia di meja resepsionis.
- **Perpanjangan Masa Aktif (`+1 Tahun`, Lite `Rp29.000` / Pro-WO `Rp39.000`)**: Menambah `365 hari` pada `expires_at` (`GREATEST(COALESCE(expires_at, NOW()), NOW()) + INTERVAL '365 days'`) langsung dari `/dashboard`.
- **Multi-Undangan 1 Akun**: Tombol `+ Buat Undangan Baru` selalu membuat baris berstatus `draft` hingga lunas atau diaktifkan dengan 1 kuota WO.

---

## 3. Pemisahan Mutlak Studio Builder dan Theme Engine

1. **Kontrak Tunggal**: Seluruh konten 10 seksi undangan disimpan pada `invitations.content_json` (`InvitationContentJSON`). Status komersial (`status`, `tier`, `expires_at`, `preview_token`, `renewal_count`, `media_purged_at`) disimpan sebagai kolom tabel `invitations`, **bukan** di dalam `content_json`.
2. **Isolasi `ThemeRenderer`**: Setiap tema berada di `src/themes/<theme_id>/ThemeRenderer.tsx` dan didaftarkan pada `src/themes/registry.ts`. Komponen tema **hanya** menerima `ThemeRendererProps` dan membaca `content_json`.
3. **Larangan Impor Silang**:
   - File di dalam `src/themes/` **dilarang keras** mengimpor modul dari `src/app/builder`, `src/lib/supabase`, `src/lib/payments`, atau `src/lib/r2`.
   - Studio Builder (`/builder/[id]`) **dilarang** mengimpor komponen internal tema secara langsung; *live preview* wajib merender melalui `src/themes/registry.ts`.
4. **Isolasi Styling**: UI aplikasi (`/dashboard`, `/builder/[id]`, `/reseller`, `/admin`) menggunakan desain fungsional netral berfont sans-serif bersih. Tema undangan menggunakan variabel CSS `--theme-*` yang di-*scope* pada kontainer root tema sehingga tidak pernah bocor ke UI Builder.
5. **Keputusan Gate di Level Halaman**: *Watermark*, *footer* *White-Label* WO, kunci form RSVP, dan *banner* preview diputuskan oleh Server Component halaman (`/[slug]` atau `/preview/[slug]`) lalu dikirim ke `ThemeRenderer` sebagai props eksplisit.

---

## 4. Aturan Anti-Curang Backend (Wajib di API & Supabase RLS)

Menyembunyikan tombol di *frontend* saja **dilarang** dianggap sebagai pengaman. Setiap pembatasan wajib ditegakkan di Next.js Route Handlers serta Supabase RLS / PostgreSQL RPC & Trigger:

1. **Blokir URL Publik saat Draft (`HTTP 404`)**:
   - Akses ke `/[slug]` wajib mengembalikan `404` (`notFound()`) apabila `status !== 'active'`.
   - Role `anon` tidak boleh diberi hak `SELECT` mentah ke baris `draft` pada tabel `invitations`.
   - Pratinjau pra-bayar hanya dapat diakses melalui `/preview/[slug]?token=<uuid>` yang kedaluwarsa dalam **48 jam**, menyertakan `<meta name="robots" content="noindex, nofollow">` + `X-Robots-Tag: noindex, nofollow`, menampilkan *watermark* diagonal, menonaktifkan kirim RSVP, dan **tanpa `og:image`** (`openGraph: null`).
2. **Payment Gate Generator WA & Buku Tamu (`HTTP 403`)**:
   - Endpoint daftar tamu WA (`/api/guests` atau `/api/invitations/[id]/guests`), endpoint kirim/moderasi/export RSVP (`/api/rsvp/[slug]`), dan kebijakan RLS/RPC terkait wajib menolak permintaan dengan `HTTP 403` selama `status !== 'active'`.
3. **Kunci `slug` Permanen & Anti-Reuse Pasangan (`HTTP 409`)**:
   - Begitu undangan berstatus `active` (`published_at IS NOT NULL`), kolom `slug` terkunci permanen di API dan Trigger PostgreSQL (`SLUG_LOCKED`).
   - Revisi nama lengkap mempelai (`couple.bride.full` dan `couple.groom.full`) dibatasi maksimal **H+7** sejak `published_at` (`COUPLE_NAME_LOCKED`) agar masa aktif 1 tahun tidak disalahgunakan untuk pasangan berbeda.
4. **Idempotensi Webhook & Kuota WO Atomik**:
   - `/api/webhooks/payment` wajib memverifikasi *cryptographic signature* gateway secara *constant-time* (`timingSafeEqual`) sebelum menyentuh database, serta memakai `transactions.gateway_ref` (`UNIQUE`) dengan `SELECT ... FOR UPDATE` di dalam transaksi database. Webhook duplikat wajib berakhir *no-op* (`already_processed`, `HTTP 200`) tanpa menggandakan kuota atau masa aktif.
   - Aktivasi klien oleh WO wajib memanggil RPC PostgreSQL `activate_invitation_with_wo_quota` yang mengunci baris `reseller_profiles` dengan `SELECT ... FOR UPDATE` sehingga klik ganda paralel tidak pernah menghasilkan saldo kuota negatif.
5. **Proteksi Kolom Komersial & Batas Media**:
   - Gunakan *column-level privileges* / trigger sehingga *client* tidak pernah bisa mengubah `status`, `tier`, `expires_at`, atau `quota_balance` secara langsung.
   - Batas galeri terkunci maksimal **15 foto** (kompresi WebP client-side `< 300 KB`, validasi ganda di `/api/upload/presign` dan constraint DB) dan ukuran audio MP3 maksimal **5 MB**.
6. **Cron Pembersihan Media R2 (`/api/cron/cleanup-r2`)**:
   - Wajib dilindungi `Authorization: Bearer $CRON_SECRET`. Mengubah undangan lewat `expires_at` menjadi `expired`, memberi masa tenggang (*grace period*) **45 hari** untuk perpanjangan, lalu menghapus objek R2 pada prefix `invitations/<id>/` dan mencatat `media_purged_at`.

---

## 5. Standar Bahasa, Estetika Editorial & Anti-AI Slop

- **Bahasa Tajam & Lugas**: Seluruh *copy* antarmuka (Bahasa Indonesia), pesan validasi, komentar arsitektur, dan dokumentasi ditulis ringkas, jelas, dan langsung ke inti fungsi.
- **Larangan AI Slop Copy**: Dilarang keras memakai kata klise seperti *"revolusioner"*, *"ekosistem sinergis"*, *"memberdayakan"*, *"game-changer"*, *"pengalaman tak terlupakan"*, *"solusi terdepan"*, atau basa-basi pembuka generik.
- **Larangan Desain Generik**: Dilarang membuat tata letak serba-gradien ungu/neon, *glow* berlebihan, atau tumpukan kartu bersarang kaku. Gunakan ruang napas lega, kontras minimal WCAG AA, tipografi serif editorial berkarakter untuk undangan, dan sans-serif presisi untuk *dashboard* / *builder*.
- **Keamanan & Kualitas Kode**: Dilarang menggunakan `any`, dilarang casting `as` tanpa validasi Zod untuk input eksternal, dilarang `dangerouslySetInnerHTML` untuk input pengguna, dan wajib `import "server-only"` pada seluruh modul pemegang kunci rahasia (`SUPABASE_SERVICE_ROLE_KEY`, `R2_SECRET_ACCESS_KEY`, `PAYMENT_SERVER_KEY`, `CRON_SECRET`).

---

## 6. Agent Skills Lokal Wajib (`.agent/skills/`)

Aktifkan dan patuhi paket keahlian di `.agent/skills/<nama-skill>/SKILL.md` sesuai area kerja (kompatibel dengan *Workspace Discovery* Antigravity IDE maupun `LocalAgentConfig(skills_paths=[".agent/skills"])` pada Google Antigravity SDK):

1. **`vowli-3d-r3f-motion`** — Saat mengerjakan *Landing Page* 3D (`@react-three/fiber`), katalog tema 3D, gerbang sampul CSS 3D, animasi 2.5D *parallax*, atau efek *3D tilt* kartu ATM.
2. **`vowli-no-slop-editorial-ui`** — Saat merancang komponen UI, halaman *landing*, *dashboard*, *builder*, sistem token `--theme-*`, atau sinkronisasi desain ke Figma.
3. **`vowli-payment-anticheat`** — Saat menulis *checkout* QRIS/VA, *webhook* pembayaran, *middleware/proxy*, *endpoint* publik/tamu/RSVP, penguncian `slug`, atau kuota WO.
4. **`vowli-supabase-r2-storage`** — Saat menulis migrasi SQL Supabase, kebijakan RLS, fungsi RPC PostgreSQL, *presigned URL* Cloudflare R2, kompresi WebP, atau *cron* pembersihan R2.
5. **`vowli-theme-engine-contract`** — Saat membangun atau memodifikasi tema di `src/themes/`, skema `content_json`, *player* YouTube BGM `1x1px`, atau *video embed* `16:9` / `9:16`.
6. **`vowli-indonesian-ux-copy`** — Saat menulis teks label Builder 9-Tab, bank kutipan 6 agama, 4 preset pesan WhatsApp, format tanggal Indonesia (`WIB`/`WITA`/`WIT`), dan istilah pernikahan lokal.

---

## 7. Disiplin Eksekusi Berfase (Wajib Berhenti Tiap Fase)

Pembangunan dieksekusi berurutan dari **Fase 0** hingga **Fase 5**. Dilarang melompati fase:
- Di akhir setiap fase kode (Fase 1 s/d Fase 5), jalankan verifikasi `npx tsc --noEmit` dan `npm run build` hingga lulus bersih tanpa *error*.
- Laporkan hasil verifikasi secara ringkas kepada pemilik proyek dan **tunggu persetujuan eksplisit** sebelum memulai fase berikutnya.
