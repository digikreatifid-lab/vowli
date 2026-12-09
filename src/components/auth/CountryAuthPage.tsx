import { AuthForm } from "@/app/(auth)/AuthForm";
import type { CountryCode } from "@/lib/countryProfiles";
import { safeNextPath } from "@/lib/http/safeNextPath";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { makeAuthT } from "@/lib/i18n/auth";
import { notFound } from "next/navigation";
import { isActiveMarket } from "@/lib/markets";

export interface CountryAuthParams {
  next?: string;
  confirmed?: string;
}

/** Halaman masuk atau daftar untuk satu negara (bahasa, format nomor, dan tautan mengikuti negara). */
export async function CountryAuthPage({
  country,
  mode,
  searchParams,
}: {
  country: CountryCode;
  mode: "login" | "register";
  searchParams: Promise<CountryAuthParams>;
}) {
  if (!isActiveMarket(country)) notFound();
  const params = await searchParams;
  const t = makeAuthT(country);
  const next = params.next ? safeNextPath(params.next, mode === "register" ? `/mulai?country=${country}` : "/dashboard") : undefined;
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12 bg-[#F4F6F9]">
      <AuthForm
        mode={mode}
        country={country}
        supabaseConfigured={isSupabaseConfigured()}
        nextPath={next}
        notice={
          mode === "login" && params.confirmed === "1"
            ? t("Tautan konfirmasi sudah dibuka. Silakan masuk dengan email dan password yang tadi Anda buat untuk melanjutkan.")
            : null
        }
      />
    </main>
  );
}
