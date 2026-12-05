"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { normalizeIndonesianPhone } from "@/lib/format";
import { trackPixel } from "@/lib/analytics/metaPixel";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthFormProps {
  mode: "login" | "register";
  supabaseConfigured: boolean;
  nextPath?: string;
}

export function AuthForm({ mode, supabaseConfigured, nextPath: nextPathProp }: AuthFormProps) {
  const nextPath = nextPathProp ?? (mode === "register" ? "/mulai" : "/dashboard");
  const [sentToEmail, setSentToEmail] = useState<string | null>(null);
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!supabaseConfigured) {
      router.push(nextPath);
      return;
    }

    const normalizedPhone = mode === "register" ? normalizeIndonesianPhone(phone) : null;
    if (mode === "register" && supabaseConfigured && !normalizedPhone) {
      setErrorMsg("Nomor WhatsApp wajib diisi dengan benar, contoh: 081234567890.");
      document.getElementById("auth-phone")?.focus();
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim() || "Pasangan Vowli", phone: normalizedPhone ?? "" },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        trackPixel("CompleteRegistration", { status: "registered" });

        if (data.session) {
          router.push(nextPath);
          router.refresh();
          return;
        }

        setSentToEmail(email.trim());
        setInfoMsg(
          "Akun berhasil dibuat. Satu langkah lagi: buka email dari Vowli lalu tekan tautan konfirmasi. Anda akan langsung dibawa ke editor undangan.",
        );
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg("Email atau kata sandi belum sesuai.");
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kendala jaringan. Silakan coba kembali.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
      <div className="space-y-1.5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <span className="w-6 h-6 rounded-lg bg-slate-900 text-white inline-flex items-center justify-center font-bold">
            V
          </span>
          <span>Vowli Studio</span>
        </Link>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 pt-2">
          {mode === "login" ? "Masuk ke Dashboard Undangan" : "Buat Akun Pengantin / WO"}
        </h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          {mode === "login"
            ? "Lanjutkan menyunting draf, memantau RSVP tamu, atau memperpanjang masa aktif."
            : "Gratis membuat dan melihat hasilnya. Bayar hanya saat undangan siap disebar."}
        </p>
      </div>

      {!supabaseConfigured && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
          <div className="font-semibold">Mode Studio Lokal Aktif</div>
          <p className="text-[11px] text-amber-800 leading-relaxed">
            Variabel Supabase belum diisi pada <code>.env.local</code>. Anda dapat langsung membuka
            Dashboard &amp; Studio Builder 9-Tab menggunakan penyimpanan lokal browser.
          </p>
          <Link
            href="/dashboard"
            className="inline-block px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            Langsung Buka Dashboard Lokal
          </Link>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium"
        >
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div
          role="status"
          className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium"
        >
          {infoMsg}
          {sentToEmail && /@gmail\.com$/i.test(sentToEmail) && (
            <a
              href="https://mail.google.com/mail/u/0/#search/from%3Avowli"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 flex w-full min-h-11 items-center justify-center rounded-xl bg-emerald-700 text-white text-xs font-bold"
            >
              Buka Gmail
            </a>
          )}
          {sentToEmail && (
            <p className="mt-2 text-[11px] text-emerald-900/80">
              Tidak ada di kotak masuk? Cek folder Spam atau Promosi.
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "register" && (
          <div>
            <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Anda / Nama Brand WO
            </label>
            <input
              id="auth-name"
              type="text"
              required={supabaseConfigured}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Wulan & Brian / Aurelia WO"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>
        )}

        {mode === "register" && (
          <div>
            <label htmlFor="auth-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              No. WhatsApp <span className="font-normal text-slate-500">(untuk bantuan membuat undangan)</span>
            </label>
            <input
              id="auth-phone"
              type="tel"
              required={supabaseConfigured}
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full min-h-11 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1">
            Alamat Email
          </label>
          <input
            id="auth-email"
            type="email"
            required={supabaseConfigured}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-slate-900"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700">
              Kata Sandi
            </label>
            {mode === "login" && (
              <Link href="/lupa-password" className="text-xs font-semibold text-slate-600 underline hover:text-slate-900">
                Lupa password?
              </Link>
            )}
          </div>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? "text" : "password"}
              required={supabaseConfigured}
              minLength={mode === "register" ? 8 : 6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "Minimal 8 karakter" : "Password Anda"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="w-full min-h-11 rounded-xl border border-slate-200 pl-3.5 pr-12 py-2.5 text-sm focus:outline-none focus:border-slate-900"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
              aria-pressed={showPassword}
              className="absolute right-0 top-0 h-full w-11 grid place-items-center text-slate-500 hover:text-slate-900 rounded-r-xl cursor-pointer"
            >
              {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
        >
          {loading
            ? "Memproses..."
            : mode === "login"
              ? "Masuk ke Studio"
              : "Daftar & Mulai Buat Undangan"}
        </button>
      </form>

      <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
        {mode === "login" ? (
          <>
            Belum punya akun?{" "}
            <Link
              href={nextPathProp ? `/register?next=${encodeURIComponent(nextPathProp)}` : "/register"}
              className="font-semibold text-slate-900 underline"
            >
              Daftar gratis
            </Link>
          </>
        ) : (
          <>
            Sudah punya akun?{" "}
            <Link
              href={`/login?next=${encodeURIComponent(nextPath)}`}
              className="font-semibold text-slate-900 underline"
            >
              Masuk di sini
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
