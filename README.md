# Vowli Invitation (v3.0)

Platform SaaS undangan pernikahan digital *self-service* (B2C) dan *Reseller / Wedding Organizer White-Label* (B2B2C) dengan panggung 3D ringan (`@react-three/fiber` *on-demand*), kontrak tema terisolasi, penyimpanan media Cloudflare R2 *zero-egress*, serta gerbang pembayaran QRIS/VA otomatis.

---

## Arsitektur & Peta Rute

| Rute | Fungsi Utama |
| :--- | :--- |
| `/` | Landing Page editorial + Panggung Amplop 3D R3F (`ssr: false`, `frameloop="demand"`) + Katalog Tema + Tabel Paket |
| `/login`, `/register` | Autentikasi Supabase (Email/Password + Google OAuth PKCE `/auth/callback`) |
| `/dashboard` | Multi-undangan 1 akun, indikator masa aktif 365 hari, perpanjangan `+1 Tahun`, dan pintasan Meja QR |
| `/builder/[id]` | Studio Builder 9-Tab + *Autosave* 1.500 ms + Kompresi WebP `< 300 KB` + Live Preview ponsel |
| `/[slug]` | Undangan publik (`HTTP 404` jika belum `active`), CSS 3D Cover Gate, YouTube BGM `1x1px`, RSVP, & Tiket QR Tamu |
| `/preview/[slug]?token=<uuid>` | Pratinjau pra-bayar 48 jam (`noindex, nofollow`, tanpa `og:image`, *watermark* diagonal, RSVP nonaktif) |
| `/reseller` | Panel Partner Wedding Organizer: profil *White-Label*, beli paket 10/25 kuota, aktivasi klien atomik |
| `/scan/[id]?key=<uuid>` | Pemindai QR Buku Tamu meja resepsionis (`VOWLI:<qr_token>`) untuk pembeli add-on `+Rp49.000` |
| `/admin` | Panel Pemilik Platform (`role = 'admin'`): GMV, transaksi QRIS/VA, log signature webhook, kode promo, & tema |
| `/api/webhooks/payment` | Webhook pembayaran dengan verifikasi SHA-512 `timingSafeEqual` + pelunasan idempoten `SELECT ... FOR UPDATE` |
| `/api/cron/cleanup-r2` | Cron harian (`0 19 * * *` UTC / `02:00 WIB`) penanda `expired` & pembersih R2 pasca *grace period* 45 hari |

---

## Migrasi Database Supabase

Jalankan berurutan pada Supabase SQL Editor atau `supabase db push`:

1. `supabase/migrations/20261124000001_vowli_core_schema.sql` — 9 tabel inti + `rate_limits` + `payment_webhook_logs`, RLS ketat, *column-level privileges*, trigger `SLUG_LOCKED` & `COUPLE_NAME_LOCKED` (H+7), dan RPC `SECURITY DEFINER`.
2. `supabase/migrations/20261124000002_seed_sage_botanical_theme.sql` — Registrasi tema ketiga `sage-botanical-3d`.
3. `supabase/migrations/20261124000003_checkin_and_admin_rpcs.sql` — RPC `checkin_guest_by_qr` dan `expire_stale_records`.
4. Opsional pengembangan lokal: `supabase/seed.sql`.

---

## Perintah Pengembangan & Verifikasi

```bash
npm install          # Memasang dependensi proyek
npm run dev          # Menjalankan server lokal (http://localhost:3000)
npx tsc --noEmit     # Verifikasi TypeScript strict + kunci kontrak Zod
npm test             # Menjalankan seluruh suite pengujian Vitest (Fase 1 - Fase 5)
npm run build        # Membangun bundel produksi Next.js
```

Lihat daftar periksa peluncuran produksi di [`docs/SOFT_LAUNCH_CHECKLIST.md`](docs/SOFT_LAUNCH_CHECKLIST.md).
