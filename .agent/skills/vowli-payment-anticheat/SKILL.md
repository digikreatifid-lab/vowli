---
name: vowli-payment-anticheat
description: >-
  Enforces Vowli Invitation's automated QRIS/VA checkout, cryptographic webhook signature verification, idempotent
  transaction processing, server-side draft 404/403 payment gates, permanent post-payment slug and couple-name locks,
  +365-day renewal logic, and atomic Wedding Organizer (WO) quota deductions. Use this skill whenever writing
  checkout flows, payment webhooks, middleware/proxy, public/preview routes, WA guest or RSVP APIs, or WO modules.
---

# Vowli Payment Gateway, Webhook Idempotency & Anti-Cheat Enforcement

Prinsip utama Vowli: **tidak ada satu pun aturan komersial atau pembatasan Draft yang boleh hanya dijaga di UI frontend**. Seluruh gerbang wajib divalidasi di Next.js Route Handlers / Server Components dan dikunci kembali di level database Supabase (RLS + RPC + Trigger).

---

## 1. Matriks Harga & Metode Pembayaran (Server-Side Source of Truth)

Semua nominal dihitung murni di server dalam bilangan bulat Rupiah (`integer`). Abaikan seluruh nominal harga yang dikirim dari *request body* *client*.

| Item (`item_type`) | Harga Dasar | Ketentuan Bisnis & Teknis |
| :--- | :--- | :--- |
| `lite` | `Rp49.000` | Aktif 365 hari, *watermark* Vowli, hanya tema statis dasar & BGM bawaan |
| `pro` | `Rp99.000` | Aktif 365 hari, bebas *watermark*, tema 3D/2.5D, video YouTube, MP3/YT BGM (promo `LAUNCH20` memotong `Rp20.000` -> `Rp79.000`) |
| Order Bump (`qr_checkin`) | `+Rp49.000` | Add-on pada `addons_json` untuk Buku Tamu QR Check-in unik per tamu |
| `renew_1y` | `Rp29.000` / `Rp39.000` | `Rp29.000` (Lite) atau `Rp39.000` (Pro / WO); menambah `+365 hari` tanpa buat ulang |
| `quota_10` / `quota_25` | `Rp350.000` / `Rp650.000` | Saldo 10 atau 25 kuota *White-Label* untuk akun Reseller / WO |

- **Metode Pembayaran**:
  1. **QRIS (Default)**: MDR 0,7% ditanggung merchant sesuai ketentuan Midtrans/DOKU.
  2. **Virtual Account (Sekunder)**: Biaya admin `Rp4.440` ditambahkan sebagai komponen biaya eksplisit pada rincian `item_details` dan `gross_amount` pembeli.
- **Validasi Pra-Checkout**:
  - Tolak *checkout* paket `lite` (`HTTP 422 CHECKOUT_BLOCKED`) bila undangan memakai tema Pro (`min_tier = 'pro'`), BGM MP3/YouTube, atau video galeri YouTube.
  - Pastikan *Pre-Publish Checklist* inti (nama mempelai, tanggal utama, acara aktif) terpenuhi sebelum membuat invoice `lite`/`pro` atau memotong kuota WO.
  - Gunakan kembali (*reuse*) invoice `pending` yang masih aktif (`< 50 menit`) dengan kombinasi item & nominal identik untuk mencegah spam transaksi saat tombol diklik berulang.

---

## 2. Protokol Webhook Idempoten (`/api/webhooks/payment`)

Halaman redirect `/checkout/finish` **dilarang keras** mengaktifkan undangan atau menambah kuota—halaman tersebut hanya mem-polling status baca di `/api/checkout/status`. Aktivasi 100% hanya sah lewat webhook terverifikasi:

1. **Verifikasi Cryptographic Signature Constant-Time**:
   - Hitung hash resmi penyedia (contoh Midtrans: `SHA-512(order_id + status_code + gross_amount + PAYMENT_SERVER_KEY)`).
   - Bandingkan menggunakan `crypto.timingSafeEqual` pada buffer yang panjangnya sama. Jika tidak cocok, catat ke log audit dan kembalikan `HTTP 401`.
2. **Transaksi Database Atomik & Idempoten (`process_paid_transaction`)**:
   - Kunci baris `transactions` berdasarkan `gateway_ref` (`UNIQUE`) dengan `SELECT ... FOR UPDATE`.
   - Apabila `transactions.status = 'paid'`, segera kembalikan `{ status: "already_processed" }` dan balas `HTTP 200` agar gateway berhenti melakukan *retry* tanpa menggandakan kuota atau masa aktif.
   - Verifikasi kesesuaian `gross_amount` notifikasi terhadap `transactions.gross_amount` di database (`AMOUNT_MISMATCH` guard).
3. **Efek Aktivasi Saat Settlement Valid**:
   - **Paket `lite` / `pro`**: Set `invitations.status = 'active'`, `tier`, `published_at = COALESCE(published_at, NOW())`, dan `expires_at = GREATEST(COALESCE(expires_at, NOW()), NOW()) + INTERVAL '365 days'`.
   - **Paket `renew_1y`**: Hanya sah jika undangan pernah terbit (`published_at IS NOT NULL`); set `status = 'active'`, `renewal_count = renewal_count + 1`, dan `expires_at = GREATEST(COALESCE(expires_at, NOW()), NOW()) + INTERVAL '365 days'`.
   - **Paket `quota_10` / `quota_25`**: Tambah `reseller_profiles.quota_balance` dan catat baris `quota_ledgers` (`delta = +10` atau `+25`, `reason = 'purchase'`, `reference_id = transaction.id` dengan *unique index* anti-duplikat).

---

## 3. Lima Gerbang Anti-Curang Wajib

### Gate 1 — Blokir URL Publik saat Draft (`HTTP 404`)
- Route `/[slug]` wajib memanggil `notFound()` (`HTTP 404`) jika undangan berstatus `draft` (atau tidak ditemukan). Jika `status = 'expired'` / lewat `expires_at`, tampilkan layar khusus *"Masa Aktif Undangan Berakhir"* tanpa merender konten undangan.
- Pratinjau pra-bayar hanya lewat `/preview/[slug]?token=<uuid>`:
  - Token UUID diverifikasi terhadap `preview_token` dan masa berlaku **48 jam** (`preview_expires_at > NOW()`).
  - Wajib menyertakan `<meta name="robots" content="noindex, nofollow">` serta HTTP header `X-Robots-Tag: noindex, nofollow`.
  - Wajib menampilkan *banner* + *watermark* diagonal pratinjau, mematikan kirim RSVP, dan **wajib `openGraph: null` (tanpa `og:image`)** agar link pratinjau buruk jika dipaksa disebar di grup WhatsApp.

### Gate 2 — Payment Gate Generator WA & Buku Tamu (`HTTP 403`)
- Endpoint `/api/guests` (atau `/api/invitations/[id]/guests`), `/api/rsvp/[slug]` (POST kirim ucapan maupun export CSV), dan `/api/checkin` wajib memeriksa status undangan di server dan menolak dengan **`HTTP 403`** (`INVITATION_NOT_ACTIVE`) selama `status !== 'active'`.
- Di UI Builder, Tab 8 (*Generator Pesan WA*) dan Tab 9 (*Moderasi Buku Tamu & Export CSV*) menampilkan *banner* kunci hingga status berubah menjadi `active`.

### Gate 3 — Kunci `slug` Permanen & Anti-Reuse 2 Pasangan (`HTTP 409`)
- Setelah `published_at IS NOT NULL` (`status === 'active'` atau pernah aktif):
  - Perubahan `slug` wajib ditolak dengan **`HTTP 409 SLUG_LOCKED`** di API dan Trigger PostgreSQL. Input `slug` di Tab 1 dinonaktifkan (`disabled`) dengan badge **Terkunci (Aktif)**.
  - Perubahan nama lengkap mempelai (`couple.bride.full` dan `couple.groom.full`) hanya diizinkan hingga **H+7** pasca-`published_at` untuk koreksi salah ketik. Lewat 7 hari, tolak dengan **`HTTP 409 COUPLE_NAME_LOCKED`** dan arahkan pengguna ke tombol **+ Buat Undangan Baru**.

### Gate 4 — Pemotongan Kuota WO Atomik (`SELECT ... FOR UPDATE`)
- Endpoint aktivasi WO memanggil RPC PostgreSQL `activate_invitation_with_wo_quota(p_invitation_id)` menggunakan konteks autentikasi user WO (`auth.uid()`).
- Di dalam satu transaksi database:
  1. `SELECT * FROM public.reseller_profiles WHERE user_id = auth.uid() FOR UPDATE;`
  2. Pastikan `quota_balance >= 1` (`QUOTA_INSUFFICIENT`) dan `(quota_expires_at IS NULL OR quota_expires_at > NOW())` (`QUOTA_EXPIRED`).
  3. Kunci baris `invitations` milik user (`FOR UPDATE`), pastikan masih `draft` (`INVITATION_NOT_DRAFT`).
  4. Kurangi `quota_balance = quota_balance - 1`, tulis jejak audit `quota_ledgers` (`delta = -1`, `reason = 'activation'`, `reference_id = invitation.id` unik), dan aktifkan undangan selama 365 hari dengan `tier = 'pro'` serta mode *White-Label* aktif.

---

## 4. Checklist Verifikasi

- [ ] Request GET ke `/[slug]` pada undangan `draft` mengembalikan status `HTTP 404`.
- [ ] Request `/preview/[slug]?token=<valid>` tidak menghasilkan tag `<meta property="og:image">` dan memuat `noindex, nofollow`.
- [ ] Request POST langsung ke endpoint tamu WA dan RSVP saat `draft` ditolak `HTTP 403`.
- [ ] Pengiriman 2x payload webhook identik hanya memproses transaksi 1x dan tetap membalas `HTTP 200`.
- [ ] 5x request paralel aktivasi kuota WO saat sisa saldo `1` hanya mengaktifkan 1 undangan dan saldo berhenti tepat di `0` (tidak pernah minus).
- [ ] Percobaan PATCH mengganti `slug` setelah aktif ditolak `HTTP 409`.
