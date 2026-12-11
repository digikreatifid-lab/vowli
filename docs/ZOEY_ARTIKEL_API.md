# API draf artikel untuk Agent Zoey

Zoey (agen SEO & GEO) menulis artikel blog lewat API ini. Artikel selalu masuk sebagai **draf**. Tayang hanya setelah pemilik membukanya di **/admin → Artikel** dan menerbitkannya.

Semua permintaan memakai header `Authorization: Bearer <ZOEY_API_KEY>`. Kunci diisi di environment server (acak, minimal 32 karakter). Kosong berarti seluruh endpoint mati. Kunci ini terpisah dari `AGENT_API_KEY`, dan tidak bisa dipakai untuk undangan atau akun.

| Metode dan jalur | Fungsi |
| :--- | :--- |
| `GET /api/agent/artikel` | Daftar artikel (id, slug, bahasa, judul, status, tanggal) untuk mengecek slug ganda |
| `POST /api/agent/artikel` | Buat draf baru. Status dipaksa `draft`, field `status` dan `published_at` diabaikan |
| `PUT /api/agent/artikel/{slug}` | Revisi draf. Hanya artikel berstatus `draft`; yang sudah terbit tidak bisa diubah dari sini (404) |
| `POST /api/agent/artikel/presign` | Izin unggah gambar ke R2 (`blog/...`). Body `{content_type, byte_size}`; unggah dengan HTTP PUT ke URL yang dikembalikan, lalu pakai URL publiknya di `cover_url` atau `![alt](url)` |

Isi body POST/PUT:

```json
{
  "slug": "cara-membuat-undangan-pernikahan-digital",
  "lang": "id",
  "title": "Cara Membuat Undangan Pernikahan Digital",
  "excerpt": "Ringkasan sampai 400 karakter.",
  "content_md": "Isi Markdown (judul, tabel, daftar, tautan, gambar, kutipan).",
  "cover_url": "https://media.vowli.art/blog/xxx.webp",
  "category": "Tips",
  "author": "Tim Vowli",
  "seo_title": "Maks. 70 karakter",
  "seo_description": "Maks. 200 karakter"
}
```

Untuk FAQPage otomatis, tulis bagian `## Pertanyaan yang sering muncul` (atau `## FAQ`) dan tiap pertanyaan sebagai `### ...?` dengan jawaban di bawahnya.

Batas: 60 permintaan tulis per jam. Kode galat: `403 FORBIDDEN`, `400 VALIDATION_ERROR`, `409 SLUG_TAKEN`, `404 NOT_FOUND`, `429 RATE_LIMITED`.
