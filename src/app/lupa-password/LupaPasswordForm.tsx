"use client";

import Link from "next/link";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CountryCode } from "@/lib/countryProfiles";
import { authPrefix, makeAuthT } from "@/lib/i18n/auth";

export function LupaPasswordForm({
  supabaseConfigured,
  expired,
  country,
}: {
  supabaseConfigured: boolean;
  expired: boolean;
  country?: CountryCode;
}) {
  const t = makeAuthT(country);
  const prefix = authPrefix(country);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!supabaseConfigured) {
      setError(t("Fitur ini aktif setelah aplikasi terhubung ke Supabase."));
      return;
    }
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(country && country !== "id" ? `/atur-password?c=${country}` : "/atur-password")}`,
      });
      if (err && /rate|limit|seconds/i.test(err.message)) {
        setError(t("Permintaan terlalu sering. Tunggu beberapa menit lalu coba lagi."));
        return;
      }
      // Pesan sama baik email terdaftar maupun tidak, agar akun orang lain tidak bisa ditebak.
      setSent(true);
    } catch {
      setError(t("Terjadi kendala jaringan. Silakan coba kembali."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div dir={country === "ae" ? "rtl" : "ltr"} className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">{t("Lupa password?")}</h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          {t("Masukkan email akun Anda. Kami kirim tautan untuk membuat password baru.")}
        </p>
      </div>

      {expired && !sent && (
        <div role="alert" className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {t("Tautan sebelumnya sudah kedaluwarsa atau dibuka di browser yang berbeda. Minta tautan baru, lalu buka di browser yang sama dengan yang Anda pakai sekarang.")}
        </div>
      )}
      {error && (
        <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
          {error}
        </div>
      )}

      {sent ? (
        <div role="status" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
          <p className="font-semibold">{t("Jika email itu terdaftar, tautan sudah dikirim.")}</p>
          <p>
            {t("Buka email dari Vowli, lalu tekan tautannya. Cek folder Spam atau Promosi bila belum ada setelah 2 menit. Buka tautan di browser yang sama dengan halaman ini.")}
          </p>
          <p>{t("Masih kesulitan? Hubungi admin lewat WhatsApp dari halaman utama, kami bantu atur ulang.")}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-xs font-semibold text-slate-700 mb-1">
              {t("Alamat Email")}
            </label>
            <input
              id="reset-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("nama@email.com")}
              className="w-full min-h-11 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !email.trim()}
            className="w-full min-h-11 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? t("Mengirim...") : t("Kirim tautan atur ulang")}
          </button>
        </form>
      )}

      <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
        {t("Ingat password?")}{" "}
        <Link href={`${prefix}/login`} className="font-semibold text-slate-900 underline">
          {t("Masuk di sini")}
        </Link>
      </div>
    </div>
  );
}
