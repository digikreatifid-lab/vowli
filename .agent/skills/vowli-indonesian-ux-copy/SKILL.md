---
name: vowli-indonesian-ux-copy
description: >-
  Enforces Vowli Invitation's natural Bahasa Indonesia UX microcopy across the 9-Tab Studio Builder, Dashboard, and
  Public Invitations, including the 6-category scripture/quote bank (Islam, Kristen, Katolik, Hindu, Buddha, Umum),
  4 automated WhatsApp broadcast presets, Indonesian timezones (WIB/WITA/WIT), couple order synchronization, and local
  wedding conventions (Akad, Resepsi, Ngunduh Mantu, Turut Mengundang). Use this skill whenever writing UI labels,
  placeholders, error messages, quote banks, WhatsApp templates, or date/currency formatters.
---

# Vowli Indonesian Wedding UX Copy, Quote Bank & WhatsApp Presets

Seluruh teks antarmuka Vowli menggunakan **Bahasa Indonesia yang sopan, hangat untuk konteks pernikahan, namun ringkas dan lugas untuk kontrol aplikasi**. Hindari terjemahan kaku mesin maupun kalimat promosi bombastis.

---

## 1. Struktur Label Baku 9-Tab Studio Builder

Pertahankan penamaan tab dan istilah kontrol yang konsisten dengan `undangan_builder_core.html`:

1. **`1. Sampul & Seksi`** — Panggilan Wanita/Pria, Tanggal Utama, Slug URL (`vowli.id/`), Foto Sampul Utama & Penutup (+ tombol `Reset` di tiap slot foto), Teks Ucapan Penutup, Musik Latar (`Lagu Bawaan` · `Upload MP3` · `Link YouTube`), toggle efek motion, serta pengatur ON/OFF seksi.
2. **`2. Ayat / Kutipan`** — Pemilih kategori (`Islam`, `Kristen`, `Katolik`, `Hindu`, `Buddha`, `Umum / Puitis`), kartu kutipan siap pakai (klik langsung mengisi teks & referensi, tetap bebas disunting manual), dan Foto Header Ayat.
3. **`3. Mempelai`** — Toggle urutan tampil (`Wanita & Pria` / `Pria & Wanita`), nama lengkap, keterangan putra/putri orang tua, akun Instagram, foto potret 3:4, dan blok opsional `Turut Mengundang`.
4. **`4. Acara & Live`** — Pemilih zona waktu (`WIB (UTC+7)`, `WITA (UTC+8)`, `WIT (UTC+9)`), 3 kartu acara (`Akad Nikah`, `Resepsi`, `Ngunduh Mantu`), tautan Google Maps, serta seksi `Live Streaming` YouTube.
5. **`5. Love Story`** — Foto sampul cerita + pilihan rasio (`Landscape (16:9)` / `Portrait (3:4)`), dan daftar bab cerita kronologis dinamis (`+ Bab Baru` / `Hapus`).
6. **`6. Galeri & Film`** — Counter `X / 15 Foto`, tombol `+ Upload Foto` (multi-file), dan tautan opsional Video Prewedding YouTube (`16:9 Cinema` / `9:16 Shorts`).
7. **`7. Gift & Kado`** — Daftar rekening bank / e-wallet (`+ Rekening`), kartu `Kado Fisik` (nama penerima + alamat pengiriman), dan unggah opsional `QRIS Pribadi`. Setiap rekening dan alamat wajib memiliki tombol salin 1-klik (`Salin Rekening` / `Salin Alamat`).
8. **`8. WA & Publikasi`** — *Pre-Publish Checklist*, Checkout QRIS/VA atau Aktivasi Kuota WO, *Preview Tampilan Link di WhatsApp (Open Graph)*, serta *Generator Pesan WhatsApp Otomatis* (input banyak tamu dipisah koma, tombol `Salin Pesan` & `Kirim WA`).
9. **`9. Buku Tamu / RSVP`** — Kartu ringkasan KPI (`Ucapan`, `Total Pax Hadir`, `Ragu`, `Tidak`), moderasi (`Sembunyikan` / `Tampilkan` / `Hapus`), dan tombol `Export CSV` (wajib menyertakan kolom `Jumlah_Pax` untuk kebutuhan katering).

---

## 2. Bank Ayat & Kutipan 6 Kategori (`QUOTE_BANK`)

Sediakan minimal daftar kutipan terkurasi berikut di `src/lib/constants.ts`:

- **`islam`**:
  - `( QS. Ar-Rum ayat 21 )` — *"Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang."*
  - `( QS. Adz-Dzariyat ayat 49 )` — *"Dan segala sesuatu Kami ciptakan berpasang-pasangan agar kamu mengingat (kebesaran Allah)."*
  - `( QS. An-Naba ayat 8 )` — *"Dan Kami menciptakan kamu berpasang-pasangan."*
- **`kristen`**:
  - `( Matius 19:6 )` — *"Demikianlah mereka bukan lagi dua, melainkan satu. Karena itu, apa yang telah dipersatukan Allah, tidak boleh diceraikan manusia."*
  - `( 1 Korintus 13:4-7 )` — *"Kasih itu sabar; kasih itu murah hati; ia tidak cemburu. Ia menutupi segala sesuatu, percaya segala sesuatu, mengharapkan segala sesuatu, sabar menanggung segala sesuatu."*
  - `( Pengkhotbah 4:9 )` — *"Berdua lebih baik dari pada seorang diri, karena mereka menerima upah yang baik dalam jerih payah mereka."*
- **`katolik`**:
  - `( Markus 10:9 )` — *"Karena itu, apa yang telah dipersatukan Allah, tidak boleh diceraikan manusia."*
  - `( Kolose 3:14 )` — *"Dan di atas semuanya itu: kenakanlah kasih, sebagai pengikat yang mempersatukan dan menyempurnakan."*
- **`hindu`**:
  - `( Rgveda X.85.42 )` — *"Ya Tuhanku Yang Maha Pengasih, anugerahkanlah kepada pasangan pengantin ini kebahagiaan, keduanya tiada terpisahkan, panjang umur, dan berbahagia bersama keluarga."*
  - `( Atharvaveda XIV.1.42 )` — *"Semoga cinta kasih dan keharmonisan senantiasa menyertai langkah kalian berdua dalam mengarungi bahtera rumah tangga."*
- **`buddha`**:
  - `( Dhammapada 204 )` — *"Kesehatan adalah keuntungan terbesar, kepuasan adalah kekayaan terbesar, kepercayaan adalah saudara terbaik, dan cinta kasih membawa kedamaian sejati."*
  - `( Sigalovada Sutta )` — *"Suami dan istri hendaknya saling menghormati, setia, saling mendukung, serta menjaga keharmonisan rumah tangga dengan penuh kasih."*
- **`umum`**:
  - `( Kutipan Pernikahan )` — *"Cinta bukan sekadar saling memandang, melainkan melihat bersama ke arah yang sama untuk selamanya."*
  - `( Kutipan Pernikahan )` — *"Dua hati, satu langkah, dan satu janji untuk saling menjaga dalam setiap musim kehidupan."*

---

## 3. Empat Preset Generator Pesan WhatsApp (`WA_PRESETS`)

Seluruh preset wajib mendukung variabel `{{nama_tamu}}`, `{{pasangan}}` (otomatis mengikuti `couple_order`), `{{tanggal}}`, dan `{{link}}` (`https://vowli.id/<slug>?to=<encodeURIComponent(nama_tamu)>` + `&g=<qr_token>` bila add-on QR Check-in aktif):

1. **`islami`**:
   > Assalamu'alaikum Warahmatullahi Wabarakatuh
   >
   > Kepada Yth. Bapak/Ibu/Saudara/i *{{nama_tamu}}*,
   >
   > Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami *{{pasangan}}* pada {{tanggal}}.
   >
   > Info lengkap & konfirmasi kehadiran dapat dibuka melalui tautan berikut:
   > {{link}}
   >
   > Wassalamu'alaikum Warahmatullahi Wabarakatuh

2. **`formal`** (*Formal Umum*):
   > Kepada Yth. Bapak/Ibu/Saudara/i *{{nama_tamu}}*,
   >
   > Dengan segala kerendahan hati, kami mengundang Bapak/Ibu/Saudara/i untuk hadir pada acara pernikahan kami *{{pasangan}}* pada {{tanggal}}.
   >
   > Detail acara & lokasi:
   > {{link}}
   >
   > Atas kehadiran dan doa restu Bapak/Ibu/Saudara/i, kami ucapkan terima kasih.

3. **`santai`** (*Santai / Teman*):
   > Halo *{{nama_tamu}}*!
   >
   > Kabar bahagia nih, kami (*{{pasangan}}*) mau menikah pada {{tanggal}}. Bakal senang banget kalau kamu bisa hadir!
   >
   > Cek detail acara & RSVP di sini ya:
   > {{link}}

4. **`kristiani`**:
   > Shalom *{{nama_tamu}}*,
   >
   > Dengan penuh ucapan syukur, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri Pemberkatan & Resepsi Pernikahan *{{pasangan}}* pada {{tanggal}}.
   >
   > Tautan undangan digital:
   > {{link}}
   >
   > Tuhan memberkati.

---

## 4. Konvensi Tanggal, Zona Waktu, Urutan Mempelai & Rupiah

- **Format Tanggal Panjang**: Gunakan locale `'id-ID'` -> `Sabtu, 28 Desember 2026`.
- **Zona Waktu Lokal**: Selalu tampilkan kode zona waktu terpilih di samping jam acara (`09:00 - Selesai WIB`, `WITA`, atau `WIT`) dan gunakan offset akurat (`+07:00`, `+08:00`, `+09:00`) saat menghitung *countdown* maupun tautan Google Calendar.
- **Sinkronisasi `couple_order`**: Jika pengguna memilih `"groom_first"` (*Pria & Wanita*), seluruh tampilan (`coupleTitle()`, judul OG default, Sampul, Hero, Seksi Mempelai, `{{pasangan}}` di pesan WA, dan Penutup) otomatis berubah dari `Wulan & Brian` menjadi `Brian & Wulan`.
- **Format Rupiah**: Tulis tanpa desimal dengan pemisah titik ribuan (`Rp49.000`, `Rp99.000`, `Rp350.000`).

---

## 5. Checklist Verifikasi

- [ ] Keenam kategori `QUOTE_BANK` dan keempat `WA_PRESETS` tersedia lengkap serta bebas salah ketik.
- [ ] Mengubah urutan `couple_order` langsung membalik nama di Sampul, Hero, Profil, Pesan WA, dan Penutup.
- [ ] Input nama tamu massal dengan pemisah koma (mis. `Bapak Hendra, dr. Nadya, Raka`) membuat baris tamu terpisah dengan URL `?to=` ter-encode rapi.
- [ ] File CSV hasil ekspor RSVP memuat header `Nama,Status,Jumlah_Pax,Ucapan,Tersembunyi`.
