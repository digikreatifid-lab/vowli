/** Isi halaman hukum Vowli (Indonesia + English). Tanggal berlaku diubah di sini saat ada revisi. */
export const LEGAL_UPDATED = "12 Desember 2026";
export const LEGAL_UPDATED_EN = "December 12, 2026";

export type Lang = "id" | "en";
export interface LegalSection { h: string; p: string[] }
export interface LegalDoc { title: string; intro: string; sections: LegalSection[] }

const OPERATOR_ID = "Vowli (vowli.art) dikelola oleh Vowli Art";
const OPERATOR_EN = "Vowli (vowli.art) is operated by Vowli Art";

export const TERMS: Record<Lang, LegalDoc> = {
  id: {
    title: "Syarat & Ketentuan",
    intro: `${OPERATOR_ID}. Dengan membuat akun, membuat undangan, atau membayar di Vowli, Anda menyetujui syarat berikut.`,
    sections: [
      { h: "1. Layanan", p: ["Vowli adalah platform pembuat undangan pernikahan digital. Anda menyusun undangan lewat Studio Builder, memilih tema, lalu menyebarkan tautan undangan kepada tamu. Paket Lite, Pro, dan Gold menentukan tema dan fitur yang tersedia. Daftar fitur dan harga yang berlaku ditampilkan di halaman harga dan di halaman pembayaran."] },
      { h: "2. Akun", p: ["Anda wajib memberi data yang benar dan menjaga kerahasiaan kata sandi. Aktivitas yang terjadi di akun Anda menjadi tanggung jawab Anda. Hubungi kami segera bila akun Anda dipakai tanpa izin."] },
      { h: "3. Pembayaran dan masa aktif", p: ["Harga ditampilkan sebelum Anda membayar. Pembeli di Indonesia membayar dengan QRIS yang dikonfirmasi admin. Pembeli di Malaysia dan Singapura membayar dengan kartu melalui Dodo Payments, yang bertindak sebagai merchant of record dan memproses pembayaran serta pajak yang berlaku.", "Setiap paket aktif selama 365 hari sejak aktivasi, ditambah masa tenggang 45 hari setelah berakhir. Naik paket selama undangan masih aktif hanya membayar selisih harga dan tidak menambah masa aktif. Perpanjangan dijual terpisah."] },
      { h: "4. Konten Anda", p: ["Anda memiliki foto, teks, musik, dan data yang Anda masukkan. Anda memberi Vowli izin terbatas untuk menyimpan dan menampilkan konten itu agar undangan dapat dibuka tamu Anda. Anda menjamin memiliki hak atas konten tersebut, termasuk foto orang lain dan lagu yang Anda tautkan."] },
      { h: "5. Yang dilarang", p: ["Dilarang memakai Vowli untuk konten melanggar hukum, menipu, mengandung kebencian atau pornografi, melanggar hak cipta, atau mengirim spam. Dilarang mencoba menembus keamanan, membebani server secara berlebihan, atau menjual ulang layanan tanpa perjanjian partner. Kami dapat menonaktifkan undangan yang melanggar aturan ini."] },
      { h: "6. Partner Wedding Organizer", p: ["Paket kuota partner (white-label) tunduk pada syarat yang sama. Partner bertanggung jawab atas undangan yang dibuat untuk kliennya dan atas penyerahan akun kepada klien."] },
      { h: "7. Ketersediaan", p: ["Kami berusaha menjaga layanan tetap berjalan, tetapi tidak menjamin bebas gangguan. Pemeliharaan atau gangguan pihak ketiga (hosting, jaringan, penyedia pembayaran) dapat memengaruhi akses sementara."] },
      { h: "8. Batas tanggung jawab", p: ["Sejauh diizinkan hukum, tanggung jawab Vowli atas klaim apa pun terkait layanan dibatasi pada jumlah yang Anda bayarkan untuk undangan yang bersangkutan. Vowli tidak bertanggung jawab atas kerugian tidak langsung, termasuk tamu yang tidak menerima atau tidak membuka tautan."] },
      { h: "9. Perubahan", p: ["Kami dapat memperbarui syarat ini. Versi terbaru selalu ada di halaman ini beserta tanggal pembaruannya. Memakai layanan setelah perubahan berarti Anda menyetujuinya."] },
      { h: "10. Hukum dan kontak", p: ["Syarat ini diatur hukum Republik Indonesia. Pertanyaan dapat dikirim lewat email dukungan atau WhatsApp admin yang tercantum di bagian Kontak di bawah."] },
    ],
  },
  en: {
    title: "Terms & Conditions",
    intro: `${OPERATOR_EN}. By creating an account, building an invitation or paying on Vowli you agree to these terms.`,
    sections: [
      { h: "1. The service", p: ["Vowli is a digital wedding invitation builder. You compose an invitation in the Studio Builder, pick a theme and share the invitation link with your guests. The Lite, Pro and Gold plans decide which themes and features are available. Current features and prices are shown on the pricing page and at checkout."] },
      { h: "2. Accounts", p: ["You must give accurate information and keep your password secret. You are responsible for activity under your account. Contact us immediately if you suspect unauthorised use."] },
      { h: "3. Payment and validity", p: ["Prices are shown before you pay. Customers in Indonesia pay by QRIS, confirmed by an admin. Customers in Malaysia and Singapore pay by card through Dodo Payments, which acts as merchant of record and handles payment processing and applicable taxes.", "Each plan is active for 365 days from activation, plus a 45-day grace period after it ends. Upgrading while an invitation is active only costs the price difference and does not extend the validity. Renewals are sold separately."] },
      { h: "4. Your content", p: ["You own the photos, text, music and data you add. You give Vowli a limited licence to store and display that content so your guests can open the invitation. You confirm you have the rights to it, including photos of other people and any songs you link."] },
      { h: "5. Prohibited use", p: ["Do not use Vowli for unlawful, fraudulent, hateful or pornographic content, for copyright infringement, or for spam. Do not attempt to breach security, overload the servers, or resell the service without a partner agreement. We may disable invitations that break these rules."] },
      { h: "6. Wedding organizer partners", p: ["Partner (white-label) quota plans follow the same terms. Partners are responsible for the invitations they create for their clients and for handing accounts over to those clients."] },
      { h: "7. Availability", p: ["We work to keep the service running but do not guarantee uninterrupted access. Maintenance or failures at third parties (hosting, networks, payment providers) may affect access temporarily."] },
      { h: "8. Limitation of liability", p: ["To the extent permitted by law, Vowli's liability for any claim relating to the service is limited to the amount you paid for the invitation concerned. Vowli is not liable for indirect losses, including guests who do not receive or open the link."] },
      { h: "9. Changes", p: ["We may update these terms. The latest version is always on this page with its update date. Continuing to use the service after a change means you accept it."] },
      { h: "10. Governing law and contact", p: ["These terms are governed by the laws of the Republic of Indonesia. Questions can be sent via the support email or admin WhatsApp number listed under Contact below."] },
    ],
  },
};

export const PRIVACY: Record<Lang, LegalDoc> = {
  id: {
    title: "Kebijakan Privasi",
    intro: `${OPERATOR_ID}. Halaman ini menjelaskan data apa yang kami kumpulkan, untuk apa, dan hak Anda.`,
    sections: [
      { h: "1. Data yang kami kumpulkan", p: ["Data akun: nama, email, nomor WhatsApp (opsional), kata sandi (disimpan terenkripsi oleh penyedia autentikasi, kami tidak melihatnya).", "Data undangan: nama mempelai, orang tua, jadwal, lokasi, foto, musik, cerita, dan informasi amplop digital yang Anda isi.", "Data tamu: nama, jumlah hadir, ucapan, dan pilihan makanan yang diisi tamu pada formulir RSVP/buku tamu undangan Anda.", "Data pembayaran: nomor referensi, jumlah, status, dan metode. Data kartu diproses langsung oleh Dodo Payments dan tidak kami simpan.", "Data teknis: alamat IP (untuk pembatasan penyalahgunaan), jenis peramban, dan log kesalahan."] },
      { h: "2. Untuk apa data dipakai", p: ["Menjalankan layanan (membuat dan menampilkan undangan, menerima RSVP), memproses pembayaran dan aktivasi, memberi dukungan lewat WhatsApp atau email, menjaga keamanan dan mencegah penyalahgunaan, serta mengukur iklan dan kinerja situs."] },
      { h: "3. Pihak ketiga yang memproses data", p: ["Supabase (database dan autentikasi), Cloudflare R2 (penyimpanan foto dan media), Dodo Payments (pembayaran kartu luar negeri), Meta Pixel (pengukuran iklan pada halaman pemasaran, pendaftaran, dan pembayaran, tidak pada halaman undangan tamu), serta layanan hosting kami. Kami tidak menjual data pribadi Anda."] },
      { h: "4. Cookie dan penyimpanan lokal", p: ["Kami memakai cookie atau penyimpanan lokal untuk sesi masuk, preferensi negara, dan kode voucher. Meta Pixel dapat memasang cookie pengukuran iklan. Anda dapat menghapus cookie lewat pengaturan peramban."] },
      { h: "5. Lama penyimpanan", p: ["Data undangan disimpan selama paket aktif dan masa tenggang 45 hari. Setelah itu undangan dan foto dapat dihapus dari sistem. Catatan transaksi disimpan sesuai kebutuhan pembukuan dan hukum."] },
      { h: "6. Hak Anda", p: ["Anda dapat meminta akses, perbaikan, atau penghapusan data akun dan undangan Anda dengan menghubungi kami. Penghapusan akun menghapus undangan beserta data tamu terkait, kecuali catatan transaksi yang wajib kami simpan."] },
      { h: "7. Data tamu undangan", p: ["Pemilik undangan adalah pihak yang mengumpulkan data tamu lewat undangannya dan bertanggung jawab memakainya dengan wajar. Kami hanya menyimpannya atas nama pemilik undangan dan tidak memakainya untuk pemasaran."] },
      { h: "8. Keamanan", p: ["Kami memakai koneksi terenkripsi (HTTPS), pembatasan akses data per akun, dan pembatasan permintaan. Tidak ada sistem yang sepenuhnya kebal, sehingga kami tidak dapat menjamin keamanan mutlak."] },
      { h: "9. Anak-anak", p: ["Layanan ditujukan bagi orang dewasa yang merencanakan pernikahan. Kami tidak sengaja mengumpulkan data anak di bawah umur."] },
      { h: "10. Perubahan dan kontak", p: ["Kebijakan ini dapat diperbarui dan versi terbaru selalu ada di halaman ini. Untuk pertanyaan atau permintaan data, hubungi kami lewat kontak di bawah."] },
    ],
  },
  en: {
    title: "Privacy Policy",
    intro: `${OPERATOR_EN}. This page explains what data we collect, why, and your rights.`,
    sections: [
      { h: "1. Data we collect", p: ["Account data: name, email, WhatsApp number (optional) and password (stored encrypted by our authentication provider; we cannot see it).", "Invitation data: names of the couple, parents, schedule, venue, photos, music, story and digital gift details you enter.", "Guest data: name, number attending, message and meal choice that guests enter on the RSVP / guestbook form of your invitation.", "Payment data: reference number, amount, status and method. Card details are processed directly by Dodo Payments and are not stored by us.", "Technical data: IP address (for abuse prevention), browser type and error logs."] },
      { h: "2. How we use data", p: ["To run the service (build and show invitations, receive RSVPs), process payments and activation, provide support via WhatsApp or email, keep the platform secure and prevent abuse, and measure advertising and site performance."] },
      { h: "3. Third parties that process data", p: ["Supabase (database and authentication), Cloudflare R2 (photo and media storage), Dodo Payments (international card payments), Meta Pixel (ad measurement on marketing, sign-up and checkout pages, not on guest invitation pages) and our hosting provider. We do not sell your personal data."] },
      { h: "4. Cookies and local storage", p: ["We use cookies or local storage for sign-in sessions, country preference and voucher codes. Meta Pixel may set advertising measurement cookies. You can clear cookies in your browser settings."] },
      { h: "5. Retention", p: ["Invitation data is kept while the plan is active and for the 45-day grace period. After that the invitation and photos may be deleted from our systems. Transaction records are kept as needed for accounting and legal purposes."] },
      { h: "6. Your rights", p: ["You may ask to access, correct or delete your account and invitation data by contacting us. Deleting an account removes your invitations and related guest data, except transaction records we are required to keep."] },
      { h: "7. Guest data", p: ["The invitation owner collects guest data through their invitation and is responsible for using it reasonably. We store it on the owner's behalf and do not use it for marketing."] },
      { h: "8. Security", p: ["We use encrypted connections (HTTPS), per-account data access controls and request rate limits. No system is completely immune, so we cannot guarantee absolute security."] },
      { h: "9. Children", p: ["The service is intended for adults planning a wedding. We do not knowingly collect data from minors."] },
      { h: "10. Changes and contact", p: ["This policy may be updated and the latest version is always on this page. For questions or data requests, contact us using the details below."] },
    ],
  },
};

export const REFUND: Record<Lang, LegalDoc> = {
  id: {
    title: "Kebijakan Pengembalian Dana",
    intro: `${OPERATOR_ID}. Vowli menjual layanan digital yang langsung aktif setelah pembayaran, sehingga berlaku ketentuan berikut.`,
    sections: [
      { h: "1. Prinsip umum", p: ["Karena undangan langsung dapat dipakai setelah diaktifkan, pembayaran yang sudah diaktifkan dan dipakai pada dasarnya tidak dapat dikembalikan. Anda dapat menyusun dan melihat pratinjau undangan sebelum membayar."] },
      { h: "2. Kapan dana dapat dikembalikan", p: ["Pembayaran ganda untuk undangan yang sama.", "Pembayaran berhasil tetapi undangan gagal aktif dan kami tidak dapat memperbaikinya dalam waktu wajar.", "Gangguan layanan berat yang menghalangi pemakaian dan tidak dapat kami selesaikan.", "Penagihan yang keliru jumlahnya."] },
      { h: "3. Cara mengajukan", p: ["Hubungi kami lewat email dukungan atau WhatsApp admin (lihat Kontak) dalam 7 hari sejak pembayaran. Sertakan email akun, nomor referensi pembayaran, dan penjelasan masalah. Kami menjawab dalam beberapa hari kerja."] },
      { h: "4. Proses", p: ["Pembayaran QRIS (Indonesia) dikembalikan lewat transfer ke rekening atas nama pembayar. Pembayaran kartu (Malaysia, Singapura) dikembalikan ke kartu semula melalui Dodo Payments; waktu masuk ke rekening bergantung pada bank penerbit kartu, biasanya beberapa hari kerja hingga beberapa minggu."] },
      { h: "5. Yang tidak dikembalikan", p: ["Perubahan pikiran setelah undangan aktif, ketidaksukaan terhadap tema yang sudah dipilih dan diaktifkan, undangan yang kedaluwarsa karena tidak diperpanjang, dan pelanggaran Syarat & Ketentuan."] },
    ],
  },
  en: {
    title: "Refund Policy",
    intro: `${OPERATOR_EN}. Vowli sells a digital service that is activated immediately after payment, so the following applies.`,
    sections: [
      { h: "1. General rule", p: ["Because an invitation can be used as soon as it is activated, payments that have been activated and used are generally non-refundable. You can build and preview your invitation before paying."] },
      { h: "2. When we refund", p: ["A duplicate payment for the same invitation.", "Payment succeeded but the invitation failed to activate and we cannot fix it within a reasonable time.", "A serious service failure that prevents use and that we cannot resolve.", "An incorrect amount charged."] },
      { h: "3. How to request", p: ["Contact us via the support email or admin WhatsApp number (see Contact) within 7 days of payment. Include your account email, the payment reference number and a description of the problem. We reply within a few business days."] },
      { h: "4. Process", p: ["QRIS payments (Indonesia) are refunded by bank transfer to an account in the payer's name. Card payments (Malaysia, Singapore) are refunded to the original card through Dodo Payments; the time to appear depends on the card issuer and is usually a few business days up to a few weeks."] },
      { h: "5. Not refundable", p: ["Change of mind after the invitation is active, dislike of a theme that was chosen and activated, invitations that expired because they were not renewed, and violations of the Terms & Conditions."] },
    ],
  },
};
