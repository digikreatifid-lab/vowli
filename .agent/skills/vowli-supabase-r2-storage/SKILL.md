---
name: vowli-supabase-r2-storage
description: >-
  Enforces Vowli Invitation's Supabase PostgreSQL 9-table schema, strict Row Level Security (RLS), column-level
  privileges, SECURITY DEFINER atomic RPCs (SELECT ... FOR UPDATE), Cloudflare R2 zero-egress presigned PUT uploads,
  client-side WebP compression (<300 KB), hard 15-photo gallery and 5 MB MP3 limits, and the 45-day post-expiry R2
  media purge cron. Use this skill whenever authoring SQL migrations, RLS policies, Supabase clients, R2 upload
  pipelines, or cleanup cron jobs.
---

# Vowli Supabase PostgreSQL, Strict RLS & Cloudflare R2 Storage

Seluruh perubahan skema database wajib ditulis sebagai migrasi berurutan di `supabase/migrations/<timestamp>_<name>.sql`. Jangan pernah memodifikasi migrasi yang sudah dijalankan; tambahkan migrasi baru.

---

## 1. Skema Inti 9 Tabel & Kebijakan Akses

Setiap tabel **wajib** mengaktifkan `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` sejak dibuat:

| Tabel | Kolom Inti | Aturan RLS & Hak Akses |
| :--- | :--- | :--- |
| `profiles` | `id` (`ref auth.users`), `name`, `phone`, `role` (`user`/`reseller`/`admin`) | User baca profil sendiri; hanya boleh `UPDATE (name, phone)`. Perubahan `role` hanya via *service role* / SQL owner. |
| `reseller_profiles` | `user_id` (PK), `brand_name`, `logo_url`, `wa_number`, `quota_balance`, `quota_expires_at` | Reseller baca baris sendiri & hanya boleh `UPDATE (brand_name, logo_url, wa_number)`. `quota_balance` hanya diubah via RPC atomik. |
| `quota_ledgers` | `id`, `reseller_id`, `delta`, `reason` (`purchase`/`activation`/`admin`), `reference_id`, `created_at` | *Append-only* via RPC `SECURITY DEFINER`. Reseller hanya `SELECT` jejak miliknya. Pasang *unique index* `(reason, reference_id)` anti-ganda. |
| `themes` | `id`, `slug` (`UNIQUE`), `name`, `min_tier` (`lite`/`pro`), `supports_3d`, `is_active` | Publik `SELECT` baris `is_active = true`; mutasi hanya `admin` / *service role*. |
| `invitations` | `id`, `owner_id`, `slug` (`UNIQUE`), `theme_id`, `tier`, `status` (`draft`/`active`/`expired`), `preview_token`, `preview_expires_at`, `content_json` (`JSONB`), `published_at`, `expires_at`, `renewal_count`, `media_purged_at` | Owner `SELECT`/`INSERT`/`DELETE` baris sendiri & hanya boleh `UPDATE (slug, theme_id, content_json)`. Role `anon` **tidak diberi `SELECT` langsung**; baca publik lewat RPC `get_public_invitation(slug)` (`status = 'active'`) dan preview lewat `get_preview_invitation(slug, token)`. |
| `guests` | `id`, `invitation_id`, `name`, `is_sent`, `qr_token` (`UNIQUE`), `checked_in_at` | Owner hanya bisa `INSERT`/`UPDATE`/`SELECT` tamu untuk undangannya sendiri **dan** wajib `invitations.status = 'active'` untuk operasi sebar WA. |
| `rsvps` | `id`, `invitation_id`, `guest_name`, `attendance` (`Hadir`/`Ragu`/`Tidak Hadir`), `pax` (`1..10`), `message`, `is_hidden`, `created_at` | Publik kirim lewat RPC rate-limited `submit_rsvp` (hanya jika `status = 'active'`). Publik baca ucapan `is_hidden = false` pada undangan aktif. Owner moderasi `UPDATE (is_hidden)` & `DELETE`. |
| `transactions` | `id`, `user_id`, `invitation_id`, `item_type`, `addons_json`, `gross_amount`, `gateway_ref` (`UNIQUE`), `status`, `paid_at` | User `SELECT` transaksi sendiri; seluruh penulisan & pelunasan hanya oleh *service role* / RPC webhook. |
| `vouchers` | `code` (PK/`UNIQUE`), `discount_type`, `discount_value`, `max_uses`, `used_count`, `expires_at`, `is_active` | Validasi kuota & potongan dieksekusi di server/RPC; mutasi oleh `admin`. |

---

## 2. Hardening PostgreSQL RPC & Trigger

1. **Keamanan Fungsi `SECURITY DEFINER`**:
   - Selalu sertakan `SET search_path = ''` dan rujuk skema eksplisit (`public.invitations`, `auth.uid()`).
   - Cabut *default execute*: `REVOKE ALL ON FUNCTION ... FROM PUBLIC, anon, authenticated;` lalu berikan `GRANT EXECUTE` hanya kepada role yang memang membutuhkannya (`service_role` untuk webhook/cron; `authenticated` untuk `activate_invitation_with_wo_quota` dan `regenerate_preview_token`).
2. **Pola Penguncian Baris (`SELECT ... FOR UPDATE`)**:
   - Pada `activate_invitation_with_wo_quota`: kunci `public.reseller_profiles` terlebih dahulu, lalu `public.invitations` (urutan konsisten mencegah *deadlock*), validasi `quota_balance >= 1` dan `status = 'draft'`, kurangi saldo `-1`, catat `quota_ledgers`, lalu set `status = 'active'` dan `expires_at = NOW() + INTERVAL '365 days'`.
   - Pada Trigger `enforce_invitation_locks`: tolak perubahan `slug` bila `OLD.published_at IS NOT NULL` (`RAISE EXCEPTION 'SLUG_LOCKED'`), dan tolak perubahan `content_json->'couple'->'bride'->>'full'` atau `'groom'->>'full'` bila `NOW() > OLD.published_at + INTERVAL '7 days'` (`RAISE EXCEPTION 'COUPLE_NAME_LOCKED'`).
3. **Constraint JSONB di Level Database**:
   - Tambahkan `CHECK (jsonb_typeof(content_json->'gallery'->'photos') = 'array' AND jsonb_array_length(content_json->'gallery'->'photos') <= 15)` pada tabel `invitations`.

---

## 3. Pipeline Upload Cloudflare R2 (Zero-Egress)

1. **DILARANG menyimpan string Base64 (`data:image/...`) di dalam `content_json`**—seluruh media wajib diunggah ke Cloudflare R2 dan disimpan sebagai URL `https://` milik domain `NEXT_PUBLIC_R2_PUBLIC_URL`.
2. **Kompresi WebP Client-Side (`< 300 KB`)**:
   - Sebelum meminta *presigned URL*, kompres gambar di browser menjadi `image/webp` dengan sisi terpanjang `<= 1600px` dan kualitas bertahap (`0.82` turun ke `0.68` bila perlu) sehingga rata-rata ukuran `< 300 KB` (batas keras server `2 MB` per foto).
3. **Batas Keras Media (Validasi Ganda UI + API `/api/upload/presign`)**:
   - **Galeri Foto**: Maksimal **15 file foto** (`MAX_GALLERY_FILES = 15`). Endpoint `/api/upload/presign` wajib menghitung `existingPhotos + pendingBatchCount <= 15` sebelum menerbitkan URL tanda tangan; foto ke-16 wajib ditolak dengan `HTTP 400` / `422`.
   - **Audio BGM MP3**: Hanya menerima MIME `audio/mpeg` dengan ukuran maksimal **5 MB** (`5 * 1024 * 1024` byte). File `> 5 MB` ditolak di *client* dan di `/api/upload/presign`.
4. **Struktur Key & Tanda Tangan S3 Presigned `PUT`**:
   - Format key undangan: `invitations/<invitation_id>/<slot>/<uuid>.webp` (atau `.mp3` untuk BGM).
   - Format key logo WO: `resellers/<user_id>/logo/<uuid>.webp`.
   - Sertakan `ContentType` dan `ContentLength` ke dalam `PutObjectCommand` yang ditandatangani (masa berlaku URL `120–300 detik`) setelah memverifikasi kepemilikan `invitation_id` oleh `auth.uid()`.

---

## 4. Cron Harian Pembersihan Media R2 (`/api/cron/cleanup-r2`)

1. Wajib memverifikasi header `Authorization: Bearer ${process.env.CRON_SECRET}` secara *constant-time* (`HTTP 401` bila salah/kosong).
2. **Tahap 1 — Transisi Kedaluwarsa**:
   - Panggil RPC `expire_due_invitations()` yang mengubah undangan `status = 'active'` dengan `expires_at <= NOW()` menjadi `status = 'expired'`.
3. **Tahap 2 — Masa Tenggang 45 Hari (*Grace Period*)**:
   - Selama `<= 45 hari` sejak `expires_at`, file media di R2 **tetap dipertahankan** agar pengguna yang menekan **Perpanjang +1 Thn** langsung pulih utuh tanpa unggah ulang foto.
4. **Tahap 3 — Purge Prefix R2**:
   - Ambil daftar undangan dengan `status = 'expired'`, `expires_at < NOW() - INTERVAL '45 days'`, dan `media_purged_at IS NULL` (proses per *batch*, mis. 50 undangan).
   - Hapus seluruh objek R2 dengan prefix `invitations/<invitation_id>/` (`ListObjectsV2` + `DeleteObjects`), bersihkan referensi URL media kadaluwarsa bila diperlukan, lalu isi `media_purged_at = NOW()`.

---

## 5. Checklist Verifikasi

- [ ] Seluruh 9 tabel memiliki `ENABLE ROW LEVEL SECURITY` dan pembatasan kolom tulis yang ketat.
- [ ] Semua fungsi `SECURITY DEFINER` memiliki `SET search_path = ''` dan `REVOKE ALL ... FROM PUBLIC`.
- [ ] Upload foto galeri ke-16 dan file MP3 `> 5 MB` ditolak baik di UI Builder maupun di `/api/upload/presign`.
- [ ] Cron `/api/cron/cleanup-r2` tidak menghapus objek R2 milik undangan yang baru kedaluwarsa `< 45 hari`.
