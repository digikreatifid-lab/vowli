import type { CountryCode } from "@/lib/countryProfiles";

/**
 * Teks dashboard untuk akun luar negeri (Inggris dan Melayu). Kunci = teks Indonesia.
 * Akun Indonesia tidak melewati kamus ini.
 */
export function dashLangFor(country: CountryCode | undefined): "id" | "en" | "ms" {
  if (!country || country === "id") return "id";
  return country === "my" ? "ms" : "en";
}

type Row = readonly [en: string, ms: string];

const D: Readonly<Record<string, Row>> = {
  "Gagal membuat draf undangan baru. Silakan coba lagi.": ["Could not create a new draft. Please try again.", "Tidak dapat mencipta draf baharu. Sila cuba lagi."],
  "Draf undangan berhasil dihapus.": ["Draft deleted.", "Draf telah dipadam."],
  "Tautan tidak bisa disalin otomatis. Salin manual dari alamat di kartu.": ["The link could not be copied automatically. Copy it from the address on the card.", "Pautan tidak dapat disalin secara automatik. Salin daripada alamat pada kad."],
  "Anda": ["there", "anda"],
  "{n} aktif": ["{n} active", "{n} aktif"],
  "{n} draf": ["{n} draft", "{n} draf"],
  "{n} kedaluwarsa": ["{n} expired", "{n} tamat tempoh"],
  "Dashboard": ["Dashboard", "Papan pemuka"],
  "Keluar": ["Log out", "Log keluar"],
  "Halo, {name}": ["Hello, {name}", "Helo, {name}"],
  "Belum ada undangan. Mulai dari yang pertama.": ["No invitations yet. Start with your first one.", "Belum ada jemputan. Mulakan dengan yang pertama."],
  "Menyiapkan...": ["Getting ready...", "Menyediakan..."],
  "+ Buat Undangan Baru": ["+ New invitation", "+ Jemputan baharu"],
  "Undangan pertama Anda dimulai dari satu tema": ["Your first invitation starts with one theme", "Jemputan pertama anda bermula dengan satu tema"],
  "Susun gratis dan lihat pratinjaunya di HP. Anda baru membayar saat siap disebar.": ["Build it for free and preview it on your phone. You only pay when it is ready to share.", "Cipta secara percuma dan lihat pratonton di telefon. Anda hanya membayar apabila sedia dikongsi."],
  "Buat undangan pertama": ["Create your first invitation", "Cipta jemputan pertama"],
  "Lihat koleksi tema": ["Browse themes", "Lihat koleksi tema"],
  "Aktif": ["Active", "Aktif"],
  "Kedaluwarsa": ["Expired", "Tamat tempoh"],
  "Draft": ["Draft", "Draf"],
  "Salin": ["Copy", "Salin"],
  "Tersalin": ["Copied", "Disalin"],
  "Salin tautan {slug}": ["Copy link {slug}", "Salin pautan {slug}"],
  "Aktif sampai": ["Active until", "Aktif sehingga"],
  "Masa aktif berakhir lebih dari 45 hari lalu. Unggah ulang foto setelah memperpanjang.": ["This invitation expired more than 45 days ago. Upload your photos again after renewing.", "Tempoh aktif tamat lebih 45 hari lalu. Muat naik semula foto selepas pembaharuan."],
  "Masa aktif berakhir. Perpanjang dalam 45 hari agar foto tetap utuh.": ["This invitation has expired. Renew within 45 days to keep your photos.", "Tempoh aktif telah tamat. Baharui dalam 45 hari supaya foto kekal."],
  "Pesan WhatsApp dan buku tamu terbuka setelah pembayaran.": ["WhatsApp sending and the guestbook unlock after payment.", "Mesej WhatsApp dan buku tetamu dibuka selepas pembayaran."],
  "Perpanjang lewat WhatsApp untuk 365 hari lagi.": ["Message us on WhatsApp to renew for another 365 days.", "Hubungi kami di WhatsApp untuk pembaharuan 365 hari lagi."],
  "Lanjutkan Edit": ["Continue editing", "Teruskan sunting"],
  "Aktifkan": ["Activate", "Aktifkan"],
  "Hapus draf ini?": ["Delete this draft?", "Padam draf ini?"],
  "Batal": ["Cancel", "Batal"],
  "Hapus": ["Delete", "Padam"],
  "Hapus draf": ["Delete draft", "Padam draf"],
  "Edit Builder": ["Edit", "Sunting"],
  "Sebar WA": ["Share", "Kongsi"],
  "Buku Tamu": ["Guestbook", "Buku tetamu"],
  "Lihat live": ["View live", "Lihat langsung"],
  "Meja QR": ["QR desk", "Meja QR"],
  "Perpanjang +1 Thn": ["Renew +1 yr", "Baharui +1 thn"],
  "Aktifkan Kembali (+1 Thn)": ["Reactivate (+1 yr)", "Aktifkan semula (+1 thn)"],
  "Dashboard Undangan": ["Invitation Dashboard", "Papan Pemuka Jemputan"],
  "STATUS PEMBAYARAN": ["PAYMENT STATUS", "STATUS PEMBAYARAN"],
  "Memeriksa Konfirmasi Pembayaran...": ["Checking your payment...", "Menyemak pengesahan pembayaran..."],
  "Menunggu konfirmasi otomatis dari penyedia pembayaran kartu.": ["Waiting for automatic confirmation from the card payment provider.", "Menunggu pengesahan automatik daripada penyedia pembayaran kad."],
  "Pembayaran Terverifikasi": ["Payment confirmed", "Pembayaran disahkan"],
  "Paket Aktif · {amount}": ["Package active · {amount}", "Pakej aktif · {amount}"],
  "Undangan Anda telah diaktifkan secara otomatis. Generator pesan WhatsApp dan Buku Tamu kini terbuka penuh.": ["Your invitation has been activated automatically. The WhatsApp message generator and the Guestbook are now fully unlocked.", "Jemputan anda telah diaktifkan secara automatik. Penjana mesej WhatsApp dan Buku Tetamu kini dibuka sepenuhnya."],
  "Mulai Sebar WA": ["Start sharing", "Mula kongsi"],
  "Invoice Kedaluwarsa": ["Payment link expired", "Pautan pembayaran tamat tempoh"],
  "Menunggu Pembayaran": ["Waiting for payment", "Menunggu pembayaran"],
  "Total Tagihan {amount}": ["Total due {amount}", "Jumlah perlu dibayar {amount}"],
  "Begitu pembayaran berhasil, sistem mengaktifkan undangan secara otomatis dalam hitungan detik.": ["As soon as the payment succeeds, your invitation is activated automatically within seconds.", "Sebaik sahaja pembayaran berjaya, jemputan diaktifkan secara automatik dalam beberapa saat."],
  "Kembali ke Dashboard": ["Back to dashboard", "Kembali ke papan pemuka"],
  "Menyiapkan undangan Anda…": ["Getting your invitation ready…", "Menyediakan jemputan anda…"],
  "Draf undangan belum bisa dibuat.": ["Your draft could not be created.", "Draf jemputan tidak dapat dicipta."],
  "Periksa koneksi lalu coba lagi, atau buka dashboard.": ["Check your connection and try again, or open the dashboard.", "Semak sambungan dan cuba lagi, atau buka papan pemuka."],
  "Coba lagi": ["Try again", "Cuba lagi"],
  "Hubungi kami di WhatsApp": ["Message us on WhatsApp", "Hubungi kami di WhatsApp"],
};

export function makeDashT(country: CountryCode | undefined) {
  const lang = dashLangFor(country);
  return function t(text: string, vars?: Record<string, string | number>): string {
    const row = D[text];
    let out = lang === "id" || !row ? text : row[lang === "en" ? 0 : 1];
    if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
    return out;
  };
}

/** Tanggal panjang sesuai bahasa dashboard. */
export function formatDashDate(isoDate: string, country: CountryCode | undefined): string | null {
  const lang = dashLangFor(country);
  if (lang === "id") return null;
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat(lang === "ms" ? "ms-MY" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(d);
}
