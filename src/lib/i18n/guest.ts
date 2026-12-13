import { AR, AR_ORDINAL } from "@/lib/i18n/guest-ar";

/**
 * Bahasa tampilan undangan untuk tamu. Teks isian pengantin (nama, alamat, kutipan) tidak
 * diterjemahkan; yang diterjemahkan hanya label tetap tema (tombol, judul seksi, form RSVP)
 * dan teks bawaan Vowli. Kunci kamus = teks bahasa Indonesia aslinya, jadi teks yang
 * belum punya terjemahan otomatis tampil apa adanya.
 */
export type GuestLang = "id" | "en" | "ms" | "ar";

export const GUEST_LANGS: ReadonlyArray<{ id: GuestLang; label: string }> = [
  { id: "id", label: "Bahasa Indonesia" },
  { id: "en", label: "English (UK)" },
  { id: "ms", label: "Bahasa Melayu (Malaysia)" },
  { id: "ar", label: "العربية (UEA / Arab)" },
];

export function parseGuestLang(v: unknown): GuestLang {
  return v === "en" || v === "ms" || v === "ar" ? v : "id";
}

type Entry = { en: string; ms: string };

const D: Readonly<Record<string, Entry>> = {
  // Sampul
  "Kepada Yth.": { en: "Dear", ms: "Kepada" },
  "The Wedding of": { en: "The Wedding of", ms: "The Wedding of" },
  "Buka Undangan": { en: "Open Invitation", ms: "Buka Jemputan" },
  "Kepada Yth. Bapak/Ibu/Saudara/i": { en: "Dear Honoured Guest", ms: "Kepada Yang Berbahagia Tuan/Puan" },
  "Tamu Undangan": { en: "Honoured Guest", ms: "Tetamu Jemputan" },
  "Mohon maaf bila ada kesalahan penulisan nama/gelar": {
    en: "Please forgive any mistakes in the spelling of names or titles",
    ms: "Harap maaf sekiranya terdapat kesilapan ejaan nama atau gelaran",
  },
  "Save the Date": { en: "Save the Date", ms: "Simpan Tarikh" },
  // Mempelai
  "Mempelai Wanita": { en: "The Bride", ms: "Pengantin Perempuan" },
  "Mempelai Pria": { en: "The Groom", ms: "Pengantin Lelaki" },
  "Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan pernikahan putra-putri kami:": {
    en: "With the blessing of God Almighty, we joyfully announce the marriage of our children:",
    ms: "Dengan memohon restu dan keredaan Tuhan Yang Maha Esa, kami bersuka cita menganjurkan majlis perkahwinan putera-puteri kami:",
  },
  // Acara
  "Akad Nikah": { en: "Marriage Ceremony", ms: "Akad Nikah" },
  "Resepsi": { en: "Reception", ms: "Majlis Resepsi" },
  "Ngunduh Mantu": { en: "Groom's Family Reception", ms: "Majlis Sebelah Lelaki" },
  "Pukul": { en: "At", ms: "Pada pukul" },
  "Selesai": { en: "Finish", ms: "Selesai" },
  "Petunjuk Google Maps": { en: "Google Maps Directions", ms: "Arah Google Maps" },
  "+ Simpan ke Kalender": { en: "+ Add to Calendar", ms: "+ Simpan ke Kalendar" },
  // Live
  "Saksikan akad dan resepsi kami secara daring melalui siaran berikut:": {
    en: "Join our ceremony and reception online through the live stream below:",
    ms: "Saksikan majlis kami secara dalam talian melalui siaran langsung di bawah:",
  },
  "Saksikan momen sakral pernikahan kami secara daring melalui siaran langsung berikut:": {
    en: "Join our ceremony and reception online through the live stream below:",
    ms: "Saksikan majlis kami secara dalam talian melalui siaran langsung di bawah:",
  },
  "Buka Siaran": { en: "Watch Live", ms: "Tonton Siaran" },
  "Salin Link": { en: "Copy Link", ms: "Salin Pautan" },
  "Tautan live streaming disalin": { en: "Live stream link copied", ms: "Pautan siaran langsung disalin" },
  // Galeri
  "Potret Kebahagiaan Kami": { en: "Our Happy Moments", ms: "Detik Kebahagiaan Kami" },
  // Hadiah
  "Doa restu Bapak/Ibu/Saudara/i sudah lebih dari cukup bagi kami. Bila ingin mengirim tanda kasih, silakan tekan tombol di bawah ini.": {
    en: "Your blessings are more than enough for us. Should you wish to send a gift, please tap the button below.",
    ms: "Doa restu anda sudah mencukupi bagi kami. Sekiranya ingin menghantar tanda kasih, sila tekan butang di bawah.",
  },
  "Doa restu Bapak/Ibu/Saudara/i merupakan karunia terindah bagi kami. Apabila hendak mengirimkan tanda kasih, silakan tekan tombol di bawah ini:": {
    en: "Your blessings are the most beautiful gift to us. Should you wish to send a gift, please tap the button below:",
    ms: "Doa restu anda merupakan hadiah terindah bagi kami. Sekiranya ingin menghantar tanda kasih, sila tekan butang di bawah:",
  },
  "Tutup Amplop Digital": { en: "Close Digital Envelope", ms: "Tutup Sampul Digital" },
  "Kirim Tanda Kasih": { en: "Send a Gift", ms: "Hantar Tanda Kasih" },
  "Salin Rekening": { en: "Copy Account Number", ms: "Salin Nombor Akaun" },
  "Nomor rekening {bank} disalin": { en: "{bank} account number copied", ms: "Nombor akaun {bank} disalin" },
  "Kirim Kado Fisik": { en: "Send a Physical Gift", ms: "Hantar Hadiah Fizikal" },
  "Alamat Penerima": { en: "Recipient Address", ms: "Alamat Penerima" },
  "Salin Alamat": { en: "Copy Address", ms: "Salin Alamat" },
  "Alamat pengiriman kado disalin": { en: "Delivery address copied", ms: "Alamat penghantaran disalin" },
  // RSVP
  "Doa restu & konfirmasi kehadiran": { en: "Blessings & RSVP", ms: "Doa restu & pengesahan kehadiran" },
  "Kirimkan doa restu dan konfirmasi kehadiran Anda untuk kedua mempelai": {
    en: "Send your blessings and confirm your attendance for the couple",
    ms: "Hantarkan doa restu dan pengesahan kehadiran anda untuk kedua-dua mempelai",
  },
  "Buku tamu aktif setelah undangan dipublikasikan": {
    en: "The guestbook opens once the invitation is published",
    ms: "Buku tetamu aktif selepas jemputan diterbitkan",
  },
  "Pada mode pratinjau, formulir kehadiran dan daftar ucapan belum bisa dipakai.": {
    en: "In preview mode the RSVP form and wishes list are not available yet.",
    ms: "Dalam mod pratonton, borang kehadiran dan senarai ucapan belum boleh digunakan.",
  },
  "Buku Tamu Terkunci pada Mode Pratinjau": { en: "Guestbook Locked in Preview Mode", ms: "Buku Tetamu Dikunci dalam Mod Pratonton" },
  "Nama Lengkap Anda": { en: "Your Full Name", ms: "Nama Penuh Anda" },
  "Nama lengkap": { en: "Full name", ms: "Nama penuh" },
  "Kehadiran": { en: "Attendance", ms: "Kehadiran" },
  "Jumlah tamu": { en: "Number of guests", ms: "Bilangan tetamu" },
  "Hadir": { en: "Attending", ms: "Hadir" },
  "Masih Ragu": { en: "Not Sure Yet", ms: "Belum Pasti" },
  "Berhalangan": { en: "Unable to Attend", ms: "Tidak Dapat Hadir" },
  "Tidak Hadir": { en: "Unable to Attend", ms: "Tidak Hadir" },
  "Ucapan": { en: "Message", ms: "Ucapan" },
  "Voice note (opsional, maks. 30 detik)": { en: "Voice note (optional, max 30 seconds)", ms: "Nota suara (pilihan, maks. 30 saat)" },
  "Rekam voice note": { en: "Record voice note", ms: "Rakam nota suara" },
  "Berhenti": { en: "Stop", ms: "Berhenti" },
  "Hapus rekaman": { en: "Delete recording", ms: "Padam rakaman" },
  "Browser ini belum mendukung perekaman suara.": { en: "This browser does not support voice recording.", ms: "Pelayar ini tidak menyokong rakaman suara." },
  "Mikrofon tidak bisa diakses. Izinkan akses mikrofon di browser Anda.": { en: "Cannot access the microphone. Please allow microphone access in your browser.", ms: "Mikrofon tidak dapat diakses. Sila benarkan akses mikrofon dalam pelayar anda." },
  "Rekaman terlalu besar, coba rekam lebih singkat.": { en: "Recording is too large, please record a shorter one.", ms: "Rakaman terlalu besar, cuba rakam lebih pendek." },
  "Rekaman kosong, coba lagi.": { en: "Recording is empty, please try again.", ms: "Rakaman kosong, cuba lagi." },
  "Ucapan terkirim, tetapi voice note gagal tersimpan.": { en: "Message sent, but the voice note could not be saved.", ms: "Ucapan dihantar, tetapi nota suara gagal disimpan." },
  "Pilihan makanan": { en: "Meal preference", ms: "Pilihan makanan" },
  "Tanpa pantangan": { en: "No restrictions", ms: "Tiada pantang larang" },
  "Halal": { en: "Halal", ms: "Halal" },
  "Vegetarian": { en: "Vegetarian", ms: "Vegetarian" },
  "Tanpa daging sapi": { en: "No beef", ms: "Tanpa daging lembu" },
  "Alergi makanan": { en: "Food allergy", ms: "Alahan makanan" },
  "Catatan makanan (opsional)": { en: "Dietary note (optional)", ms: "Catatan pemakanan (pilihan)" },
  "Tuliskan ucapan & doa Anda...": { en: "Write your wishes & prayers...", ms: "Tulis ucapan & doa anda..." },
  "Tuliskan ucapan & doa terbaik Anda...": { en: "Write your best wishes & prayers...", ms: "Tulis ucapan & doa terbaik anda..." },
  "Mengirim...": { en: "Sending...", ms: "Menghantar..." },
  "Kirim Ucapan & Konfirmasi": { en: "Send Wishes & RSVP", ms: "Hantar Ucapan & Pengesahan" },
  "Ucapan & konfirmasi kehadiran terkirim": { en: "Wishes & RSVP sent", ms: "Ucapan & pengesahan kehadiran dihantar" },
  "Gagal mengirim konfirmasi RSVP.": { en: "Could not send your RSVP.", ms: "Gagal menghantar RSVP." },
  // Penutup & navigasi
  "Turut Mengundang": { en: "Together With", ms: "Turut Menjemput" },
  "Kami yang berbahagia,": { en: "With love,", ms: "Kami yang berbahagia," },
  "Dibuat dengan": { en: "Made with", ms: "Dibuat dengan" },
  "Kembali ke atas": { en: "Back to top", ms: "Kembali ke atas" },
  "Hentikan gulir otomatis": { en: "Stop auto-scroll", ms: "Henti tatal automatik" },
  "Mulai gulir otomatis": { en: "Start auto-scroll", ms: "Mula tatal automatik" },
  "Jeda musik latar": { en: "Pause background music", ms: "Jeda muzik latar" },
  "Putar musik latar": { en: "Play background music", ms: "Main muzik latar" },
  "Jeda musik": { en: "Pause music", ms: "Jeda muzik" },
  "Putar musik": { en: "Play music", ms: "Main muzik" },
  "Hentikan Auto-Scroll": { en: "Stop Auto-Scroll", ms: "Henti Tatal Automatik" },
  "Auto-Scroll Undangan": { en: "Auto-Scroll Invitation", ms: "Tatal Automatik Jemputan" },
  "Navigasi seksi undangan": { en: "Invitation sections", ms: "Seksyen jemputan" },
  "Navigasi Seksi Undangan": { en: "Invitation sections", ms: "Seksyen jemputan" },
  "Mempelai": { en: "Couple", ms: "Pengantin" },
  "Acara": { en: "Events", ms: "Majlis" },
  "Galeri": { en: "Gallery", ms: "Galeri" },
  "Gift": { en: "Gift", ms: "Hadiah" },
  "Pratinjau Foto Galeri": { en: "Gallery photo preview", ms: "Pratonton foto galeri" },
  "Pratinjau foto galeri": { en: "Gallery photo preview", ms: "Pratonton foto galeri" },
  "Berikutnya →": { en: "Next →", ms: "Seterusnya →" },
  "Pratinjau Draf 48 Jam · Belum Aktif": { en: "48-Hour Draft Preview · Not Active", ms: "Pratonton Draf 48 Jam · Belum Aktif" },
  "Nomor Rekening": { en: "Account Number", ms: "Nombor Akaun" },
  "Atas Nama": { en: "Account Name", ms: "Atas Nama" },
  "Orang": { en: "guest(s)", ms: "orang" },
  "org": { en: "guest(s)", ms: "orang" },
  "Merupakan suatu kebahagiaan dan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.": {
    en: "It would be our greatest joy and honour to have you join us and share your blessings.",
    ms: "Merupakan suatu kebahagiaan dan kehormatan bagi kami sekiranya tuan/puan berkenan hadir dan memberikan doa restu.",
  },
  // Hitung mundur
  "Hari": { en: "Days", ms: "Hari" },
  "Jam": { en: "Hours", ms: "Jam" },
  "Menit": { en: "Minutes", ms: "Minit" },
  "Detik": { en: "Seconds", ms: "Saat" },
  "Tempel tautan YouTube yang valid pada Studio Builder.": {
    en: "Paste a valid YouTube link in the builder.",
    ms: "Tampal pautan YouTube yang sah dalam builder.",
  },
};

const LOCALE: Record<GuestLang, string> = { id: "id-ID", en: "en-GB", ms: "ms-MY", ar: "ar-AE-u-nu-latn" };

export interface GuestI18n {
  lang: GuestLang;
  dir: "ltr" | "rtl";
  /** Terjemahkan teks tetap. `{nama}` pada kunci diisi dari vars. */
  t: (text: string, vars?: Record<string, string>) => string;
  /** Tanggal panjang sesuai bahasa, mis. "Sunday, 21 December 2026". */
  fmtDate: (isoDate: string) => string;
  /** Terjemahkan teks bawaan yang bisa diedit pengantin (hanya bila masih sama dengan bawaan). */
  tUser: (text: string) => string;
}

export function createGuestI18n(lang: GuestLang, country?: string): GuestI18n {
  const t = (text: string, vars?: Record<string, string>) => {
    const hit = lang === "id" ? undefined : lang === "ar" ? AR[text] : D[text]?.[lang];
    let out = hit ?? text;
    if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(v);
    return out;
  };
  const fmtDate = (isoDate: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
    if (!m) return isoDate;
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
    if (Number.isNaN(d.getTime())) return isoDate;
    return new Intl.DateTimeFormat(lang === "en" && country === "us" ? "en-US" : LOCALE[lang], {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(d);
  };
  const ORD: Record<string, Entry> = {
    Pertama: { en: "first", ms: "pertama" },
    Kedua: { en: "second", ms: "kedua" },
    Ketiga: { en: "third", ms: "ketiga" },
    Keempat: { en: "fourth", ms: "keempat" },
    Kelima: { en: "fifth", ms: "kelima" },
    Bungsu: { en: "youngest", ms: "bongsu" },
    Tunggal: { en: "only", ms: "tunggal" },
  };
  const tUser = (text: string) => {
    if (lang === "id" || !text) return text;
    const direct = lang === "ar" ? AR[text] : D[text]?.[lang];
    if (direct) return direct;
    // "Putri Pertama dari Bapak X & Ibu Y"
    if (lang === "ar") {
      const am = /^(Putra|Putri)\s+(\w+)\s+(?:dari\s+)?(.*)$/i.exec(text.trim());
      const ao = am ? AR_ORDINAL[am[2]!.charAt(0).toUpperCase() + am[2]!.slice(1).toLowerCase()] : undefined;
      if (am && ao) {
        const son = am[1]!.toLowerCase() === "putra";
        const parents = am[3]!.replace(/\bBapak\b/g, "السيد").replace(/\bIbu\b/g, "السيدة").replace(/\s*&\s*/g, " و");
        return `${son ? "الابن" : "الابنة"} ${son ? ao.m : ao.f} لـ${parents}`;
      }
      return text.replace(/Selesai/g, AR["Selesai"]!);
    }
    const m = /^(Putra|Putri)\s+(\w+)\s+(?:dari\s+)?(.*)$/i.exec(text.trim());
    if (m) {
      const son = m[1]!.toLowerCase() === "putra";
      const ord = ORD[m[2]!.charAt(0).toUpperCase() + m[2]!.slice(1).toLowerCase()]?.[lang];
      const parents = m[3]!
        .replace(/\bBapak\b/g, lang === "en" ? "Mr." : "Encik")
        .replace(/\bIbu\b/g, lang === "en" ? "Mrs." : "Puan");
      if (ord) {
        return lang === "en"
          ? `${ord.charAt(0).toUpperCase()}${ord.slice(1)} ${son ? "son" : "daughter"} of ${parents}`
          : `${son ? "Putera" : "Puteri"} ${ord} kepada ${parents}`;
      }
    }
    return text.replace(/Selesai/g, D["Selesai"]![lang]);
  };
  return { lang, dir: lang === "ar" ? "rtl" : "ltr", t, fmtDate, tUser };
}

