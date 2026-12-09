"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CountryCode } from "@/lib/countryProfiles";
import { makeAuthT } from "@/lib/i18n/auth";

export function AturPasswordForm({ supabaseConfigured, country }: { supabaseConfigured: boolean; country?: CountryCode }) {
  const t = makeAuthT(country);
  const router = useRouter();
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!supabaseConfigured) {
      setHasSession(false);
      return;
    }
    void createSupabaseBrowserClient()
      .auth.getUser()
      .then(({ data }) => setHasSession(Boolean(data.user)));
  }, [supabaseConfigured]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(t("Password minimal 8 karakter."));
      return;
    }
    if (password !== confirm) {
      setError(t("Kedua password belum sama."));
      return;
    }
    setLoading(true);
    try {
      const { error: err } = await createSupabaseBrowserClient().auth.updateUser({ password });
      if (err) {
        setError(
          /same|different/i.test(err.message)
            ? t("Password baru harus berbeda dari yang lama.")
            : t("Password belum bisa diganti. Minta tautan baru lalu coba lagi."),
        );
        return;
      }
      setDone(true);
      window.setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 1200);
    } catch {
      setError(t("Terjadi kendala jaringan. Silakan coba kembali."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div dir={country === "ae" ? "rtl" : "ltr"} className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
      <h1 className="text-xl font-bold tracking-tight text-slate-900">{t("Buat password baru")}</h1>

      {hasSession === null ? (
        <p className="text-xs text-slate-500">{t("Memeriksa tautan…")}</p>
      ) : !hasSession ? (
        <div className="space-y-3">
          <div role="alert" className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {t("Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru, lalu buka di browser yang sama.")}
          </div>
          <Link
            href={`/lupa-password?expired=1${country && country !== "id" ? `&c=${country}` : ""}`}
            className="flex w-full min-h-11 items-center justify-center rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            {t("Minta tautan baru")}
          </Link>
        </div>
      ) : done ? (
        <div role="status" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
          {t("Password berhasil diganti. Mengarahkan ke dashboard…")}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="new-password" className="block text-xs font-semibold text-slate-700 mb-1">
              {t("Password baru")}
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={show ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("Minimal 8 karakter")}
                className="w-full min-h-11 rounded-xl border border-slate-200 pl-3.5 pr-12 py-2.5 text-sm focus:outline-none focus:border-slate-900"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? t("Sembunyikan kata sandi") : t("Lihat kata sandi")}
                aria-pressed={show}
                className="absolute right-0 top-0 h-full w-11 grid place-items-center text-slate-500 hover:text-slate-900 rounded-r-xl cursor-pointer"
              >
                {show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="confirm-password" className="block text-xs font-semibold text-slate-700 mb-1">
              {t("Ulangi password baru")}
            </label>
            <input
              id="confirm-password"
              type={show ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full min-h-11 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-11 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
          >
            {loading ? t("Menyimpan...") : t("Simpan password baru")}
          </button>
        </form>
      )}
    </div>
  );
}
