import type { CountryCode } from "@/lib/countryProfiles";

/**
 * Teks halaman masuk, daftar, lupa dan atur password per negara.
 * Kunci = teks Indonesia (bawaan). Teks tanpa terjemahan tampil Indonesia.
 */
export type AuthLang = "id" | "en" | "ms" | "ar";

export function authLangFor(country: CountryCode | undefined): AuthLang {
  if (country === "my") return "ms";
  if (country === "ae") return "ar";
  if (country === "uk" || country === "us" || country === "sg") return "en";
  return "id";
}

/** Awalan rute halaman negara. */
export function authPrefix(country: CountryCode | undefined): string {
  switch (country) {
    case "uk":
      return "/en";
    case "us":
      return "/us";
    case "sg":
      return "/sg";
    case "my":
      return "/my";
    case "ae":
      return "/ae";
    default:
      return "";
  }
}

type Row = readonly [en: string, ms: string, ar: string];

const D: Readonly<Record<string, Row>> = {
  "Pendaftaran belum berhasil. Periksa data Anda lalu coba lagi.": ["Sign-up did not go through. Please check your details and try again.", "Pendaftaran tidak berjaya. Sila semak maklumat anda dan cuba lagi.", "لم يتم التسجيل. تحقق من بياناتك وحاول مرة أخرى."],
  "Email ini sudah terdaftar. Silakan masuk, atau pakai Lupa password bila lupa.": ["This email is already registered. Please log in, or use Forgot password.", "E-mel ini sudah berdaftar. Sila log masuk, atau guna Lupa kata laluan.", "هذا البريد مسجّل بالفعل. سجّل الدخول أو استخدم نسيت كلمة المرور."],
  "Terlalu banyak percobaan dalam waktu singkat. Tunggu beberapa menit lalu coba lagi.": ["Too many attempts in a short time. Wait a few minutes and try again.", "Terlalu banyak percubaan dalam masa singkat. Tunggu beberapa minit dan cuba lagi.", "محاولات كثيرة في وقت قصير. انتظر بضع دقائق ثم حاول مرة أخرى."],
  "Password terlalu pendek atau mudah ditebak. Gunakan minimal 8 karakter.": ["The password is too short or easy to guess. Use at least 8 characters.", "Kata laluan terlalu pendek atau mudah diteka. Guna sekurang-kurangnya 8 aksara.", "كلمة المرور قصيرة أو سهلة التخمين. استخدم 8 أحرف على الأقل."],
  "Format email belum benar. Contoh: nama@gmail.com.": ["The email format is not right. Example: name@gmail.com.", "Format e-mel tidak betul. Contoh: nama@gmail.com.", "صيغة البريد غير صحيحة. مثال: name@gmail.com."],
  "Pendaftaran sedang ditutup sementara. Hubungi admin Vowli lewat WhatsApp.": ["Sign-up is temporarily closed. Please contact Vowli on WhatsApp.", "Pendaftaran ditutup sementara. Sila hubungi Vowli melalui WhatsApp.", "التسجيل مغلق مؤقتاً. تواصل مع Vowli عبر واتساب."],
  "Nomor WhatsApp wajib diisi dengan benar, contoh: 081234567890.": ["Please enter a valid WhatsApp number, e.g. {example}.", "Sila isi nombor WhatsApp yang sah, cth: {example}.", "أدخل رقم واتساب صحيحاً، مثال: {example}."],
  "Akun berhasil dibuat. Satu langkah lagi: buka email dari Vowli lalu tekan tautan konfirmasi. Anda akan langsung dibawa ke editor undangan.": ["Account created. One more step: open the email from Vowli and tap the confirmation link. You will go straight to the invitation editor.", "Akaun berjaya dicipta. Satu langkah lagi: buka e-mel daripada Vowli dan tekan pautan pengesahan. Anda akan terus dibawa ke penyunting jemputan.", "تم إنشاء الحساب. خطوة أخيرة: افتح رسالة Vowli واضغط رابط التأكيد. ستنتقل مباشرة إلى محرر الدعوة."],
  "Email Anda belum dikonfirmasi. Buka email dari Vowli lalu tekan tautan konfirmasi, kemudian masuk lagi di sini.": ["Your email is not confirmed yet. Open the email from Vowli, tap the confirmation link, then log in here again.", "E-mel anda belum disahkan. Buka e-mel daripada Vowli, tekan pautan pengesahan, kemudian log masuk semula di sini.", "لم يتم تأكيد بريدك بعد. افتح رسالة Vowli واضغط رابط التأكيد، ثم سجّل الدخول هنا مرة أخرى."],
  "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.": ["Too many attempts. Wait a few minutes and try again.", "Terlalu banyak percubaan. Tunggu beberapa minit dan cuba lagi.", "محاولات كثيرة. انتظر بضع دقائق ثم حاول مرة أخرى."],
  "Email atau password belum sesuai. Lupa password? Tekan tautan Lupa password di atas kolom password.": ["The email or password does not match. Forgot your password? Tap the link above the password field.", "E-mel atau kata laluan tidak sepadan. Lupa kata laluan? Tekan pautan di atas ruang kata laluan.", "البريد أو كلمة المرور غير صحيحة. نسيت كلمة المرور؟ اضغط الرابط فوق خانة كلمة المرور."],
  "Terjadi kendala jaringan. Silakan coba kembali.": ["A network problem occurred. Please try again.", "Berlaku masalah rangkaian. Sila cuba lagi.", "حدثت مشكلة في الشبكة. حاول مرة أخرى."],
  "Masuk ke Dashboard Undangan": ["Log in to your invitation dashboard", "Log masuk ke papan pemuka jemputan", "تسجيل الدخول إلى لوحة الدعوات"],
  "Buat Akun Pengantin / WO": ["Create your account", "Cipta akaun anda", "أنشئ حسابك"],
  "Lanjutkan menyunting draf, memantau RSVP tamu, atau memperpanjang masa aktif.": ["Keep editing your draft, track guest RSVPs or renew your invitation.", "Teruskan menyunting draf, pantau RSVP tetamu atau lanjutkan tempoh aktif.", "تابع تعديل المسودة، وراقب تأكيدات الحضور، أو جدّد الدعوة."],
  "Gratis membuat dan melihat hasilnya. Bayar hanya saat undangan siap disebar.": ["Free to create and preview. Pay only when your invitation is ready to share.", "Percuma untuk mencipta dan melihat hasilnya. Bayar hanya apabila jemputan sedia dikongsi.", "الإنشاء والمعاينة مجانية. ادفع فقط عندما تصبح الدعوة جاهزة للمشاركة."],
  "Buka Gmail": ["Open Gmail", "Buka Gmail", "افتح Gmail"],
  "Mengirim...": ["Sending...", "Menghantar...", "جارٍ الإرسال..."],
  "Email konfirmasi sudah dikirim ulang": ["Confirmation email sent again", "E-mel pengesahan telah dihantar semula", "تم إرسال رسالة التأكيد مرة أخرى"],
  "Kirim ulang email konfirmasi": ["Resend confirmation email", "Hantar semula e-mel pengesahan", "إعادة إرسال رسالة التأكيد"],
  "Belum bisa mengirim ulang. Tunggu beberapa menit lalu coba lagi.": ["Could not resend. Wait a few minutes and try again.", "Tidak dapat menghantar semula. Tunggu beberapa minit dan cuba lagi.", "تعذّر إعادة الإرسال. انتظر بضع دقائق وحاول مرة أخرى."],
  "Tidak ada di kotak masuk? Cek folder Spam atau Promosi.": ["Not in your inbox? Check Spam or Promotions.", "Tiada dalam peti masuk? Semak folder Spam atau Promosi.", "لا تجده في البريد الوارد؟ تحقق من الرسائل غير المرغوبة أو الترويجية."],
  "Nama Anda / Nama Brand WO": ["Your name", "Nama anda", "اسمك"],
  "Contoh: Wulan & Brian / Aurelia WO": ["e.g. Emily & James", "cth: Aisyah & Hakim", "مثال: سارة وأحمد"],
  "No. WhatsApp": ["WhatsApp number", "Nombor WhatsApp", "رقم واتساب"],
  "(untuk bantuan membuat undangan)": ["(so we can help with your invitation)", "(supaya kami dapat membantu jemputan anda)", "(لنساعدك في دعوتك)"],
  "Alamat Email": ["Email address", "Alamat e-mel", "البريد الإلكتروني"],
  "nama@email.com": ["name@email.com", "nama@email.com", "name@email.com"],
  "Kata Sandi": ["Password", "Kata laluan", "كلمة المرور"],
  "Lupa password?": ["Forgot password?", "Lupa kata laluan?", "نسيت كلمة المرور؟"],
  "Minimal 8 karakter": ["At least 8 characters", "Sekurang-kurangnya 8 aksara", "8 أحرف على الأقل"],
  "Password Anda": ["Your password", "Kata laluan anda", "كلمة مرورك"],
  "Sembunyikan kata sandi": ["Hide password", "Sembunyikan kata laluan", "إخفاء كلمة المرور"],
  "Lihat kata sandi": ["Show password", "Papar kata laluan", "إظهار كلمة المرور"],
  "Memproses...": ["Processing...", "Memproses...", "جارٍ المعالجة..."],
  "Masuk ke Studio": ["Log in", "Log masuk", "تسجيل الدخول"],
  "Daftar & Mulai Buat Undangan": ["Sign up & start your invitation", "Daftar & mula cipta jemputan", "سجّل وابدأ دعوتك"],
  "Belum punya akun?": ["Don't have an account?", "Belum ada akaun?", "ليس لديك حساب؟"],
  "Daftar gratis": ["Sign up free", "Daftar percuma", "سجّل مجاناً"],
  "Sudah punya akun?": ["Already have an account?", "Sudah ada akaun?", "لديك حساب بالفعل؟"],
  "Masuk di sini": ["Log in here", "Log masuk di sini", "سجّل الدخول هنا"],
  "Masuk Studio": ["Log in", "Log masuk", "تسجيل الدخول"],
  "Daftar Akun": ["Sign up", "Daftar akaun", "إنشاء حساب"],
  "Tautan konfirmasi sudah dibuka. Silakan masuk dengan email dan password yang tadi Anda buat untuk melanjutkan.": ["Your confirmation link was opened. Please log in with the email and password you just created.", "Pautan pengesahan telah dibuka. Sila log masuk dengan e-mel dan kata laluan yang anda baru cipta.", "تم فتح رابط التأكيد. سجّل الدخول بالبريد وكلمة المرور اللذين أنشأتهما."],
  "Fitur ini aktif setelah aplikasi terhubung ke Supabase.": ["This feature is available once the app is connected.", "Ciri ini aktif selepas aplikasi disambungkan.", "تتوفر هذه الميزة بعد ربط التطبيق."],
  "Permintaan terlalu sering. Tunggu beberapa menit lalu coba lagi.": ["Too many requests. Wait a few minutes and try again.", "Terlalu banyak permintaan. Tunggu beberapa minit dan cuba lagi.", "طلبات كثيرة. انتظر بضع دقائق ثم حاول مرة أخرى."],
  "Masukkan email akun Anda. Kami kirim tautan untuk membuat password baru.": ["Enter your account email. We will send a link to create a new password.", "Masukkan e-mel akaun anda. Kami akan hantar pautan untuk mencipta kata laluan baharu.", "أدخل بريد حسابك. سنرسل رابطاً لإنشاء كلمة مرور جديدة."],
  "Tautan sebelumnya sudah kedaluwarsa atau dibuka di browser yang berbeda. Minta tautan baru, lalu buka di browser yang sama dengan yang Anda pakai sekarang.": ["The previous link has expired or was opened in a different browser. Request a new link and open it in the same browser you are using now.", "Pautan sebelum ini telah tamat tempoh atau dibuka dalam pelayar lain. Minta pautan baharu dan buka dalam pelayar yang sama.", "انتهت صلاحية الرابط السابق أو فُتح في متصفح آخر. اطلب رابطاً جديداً وافتحه في المتصفح نفسه."],
  "Jika email itu terdaftar, tautan sudah dikirim.": ["If that email is registered, the link has been sent.", "Jika e-mel itu berdaftar, pautan telah dihantar.", "إذا كان البريد مسجلاً، فقد أُرسل الرابط."],
  "Buka email dari Vowli, lalu tekan tautannya. Cek folder Spam atau Promosi bila belum ada setelah 2 menit. Buka tautan di browser yang sama dengan halaman ini.": ["Open the email from Vowli and tap the link. Check Spam or Promotions if it has not arrived after 2 minutes. Open the link in the same browser as this page.", "Buka e-mel daripada Vowli dan tekan pautannya. Semak Spam atau Promosi jika belum tiba selepas 2 minit. Buka pautan dalam pelayar yang sama dengan halaman ini.", "افتح رسالة Vowli واضغط الرابط. تحقق من الرسائل غير المرغوبة إن لم تصل بعد دقيقتين. افتح الرابط في المتصفح نفسه."],
  "Masih kesulitan? Hubungi admin lewat WhatsApp dari halaman utama, kami bantu atur ulang.": ["Still stuck? Message us on WhatsApp from the home page and we will help you reset it.", "Masih menghadapi masalah? Hubungi kami melalui WhatsApp dari halaman utama, kami akan bantu.", "ما زلت تواجه مشكلة؟ راسلنا عبر واتساب من الصفحة الرئيسية وسنساعدك."],
  "Kirim tautan atur ulang": ["Send reset link", "Hantar pautan tetapan semula", "إرسال رابط إعادة التعيين"],
  "Ingat password?": ["Remember your password?", "Ingat kata laluan?", "تتذكر كلمة المرور؟"],
  "Password minimal 8 karakter.": ["Password must be at least 8 characters.", "Kata laluan mestilah sekurang-kurangnya 8 aksara.", "كلمة المرور 8 أحرف على الأقل."],
  "Kedua password belum sama.": ["The two passwords do not match.", "Kedua-dua kata laluan tidak sama.", "كلمتا المرور غير متطابقتين."],
  "Password baru harus berbeda dari yang lama.": ["The new password must be different from the old one.", "Kata laluan baharu mesti berbeza daripada yang lama.", "يجب أن تختلف كلمة المرور الجديدة عن القديمة."],
  "Password belum bisa diganti. Minta tautan baru lalu coba lagi.": ["The password could not be changed. Request a new link and try again.", "Kata laluan tidak dapat ditukar. Minta pautan baharu dan cuba lagi.", "تعذّر تغيير كلمة المرور. اطلب رابطاً جديداً وحاول مرة أخرى."],
  "Buat password baru": ["Create a new password", "Cipta kata laluan baharu", "إنشاء كلمة مرور جديدة"],
  "Memeriksa tautan…": ["Checking the link…", "Menyemak pautan…", "جارٍ التحقق من الرابط…"],
  "Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru, lalu buka di browser yang sama.": ["The link is invalid or has expired. Request a new link and open it in the same browser.", "Pautan tidak sah atau telah tamat tempoh. Minta pautan baharu dan buka dalam pelayar yang sama.", "الرابط غير صالح أو منتهي. اطلب رابطاً جديداً وافتحه في المتصفح نفسه."],
  "Minta tautan baru": ["Request a new link", "Minta pautan baharu", "اطلب رابطاً جديداً"],
  "Password berhasil diganti. Mengarahkan ke dashboard…": ["Password changed. Taking you to your dashboard…", "Kata laluan berjaya ditukar. Membawa anda ke papan pemuka…", "تم تغيير كلمة المرور. جارٍ نقلك إلى لوحة التحكم…"],
  "Password baru": ["New password", "Kata laluan baharu", "كلمة المرور الجديدة"],
  "Ulangi password baru": ["Repeat new password", "Ulang kata laluan baharu", "أعد كتابة كلمة المرور الجديدة"],
  "Menyimpan...": ["Saving...", "Menyimpan...", "جارٍ الحفظ..."],
  "Simpan password baru": ["Save new password", "Simpan kata laluan baharu", "حفظ كلمة المرور الجديدة"],
  "Lupa Password": ["Forgot password", "Lupa kata laluan", "نسيت كلمة المرور"],
  "Atur Password Baru": ["Set a new password", "Tetapkan kata laluan baharu", "تعيين كلمة مرور جديدة"],
};

export const PHONE_EXAMPLE: Record<string, string> = {
  id: "081234567890",
  my: "0123456789",
  sg: "91234567",
  uk: "07123456789",
  us: "2025550123",
  ae: "0501234567",
};

/** Mengembalikan fungsi terjemah untuk negara. Teks tak dikenal tampil apa adanya. */
export function makeAuthT(country: CountryCode | undefined) {
  const lang = authLangFor(country);
  return function t(text: string, vars?: Record<string, string>): string {
    const row = D[text];
    let out = lang === "id" || !row ? text : row[lang === "en" ? 0 : lang === "ms" ? 1 : 2];
    if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(v);
    return out;
  };
}

/** Nomor WhatsApp internasional (digit saja, kode negara disertakan) atau null bila tidak masuk akal. */
export function normalizeIntlPhone(raw: string, country: CountryCode): string | null {
  let d = raw.replace(/[^0-9]/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  const CC: Record<string, { cc: string; local: RegExp }> = {
    my: { cc: "60", local: /^0/ },
    sg: { cc: "65", local: /^[89]\d{7}$/ },
    uk: { cc: "44", local: /^0/ },
    us: { cc: "1", local: /^[2-9]\d{9}$/ },
    ae: { cc: "971", local: /^0/ },
  };
  const c = CC[country];
  if (c) {
    if (country === "sg" || country === "us") {
      if (c.local.test(d)) d = `${c.cc}${d}`;
    } else if (c.local.test(d)) {
      d = `${c.cc}${d.slice(1)}`;
    }
  }
  return d.length >= 8 && d.length <= 15 ? d : null;
}
