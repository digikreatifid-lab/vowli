import type { Metadata } from "next";
import { safeNextPath } from "@/lib/http/safeNextPath";
import { AuthForm } from "@/app/(auth)/AuthForm";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export const metadata: Metadata = {
  title: "Masuk Studio",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; confirmed?: string }>;
}) {
  const params = await searchParams;
  const safeNext = safeNextPath(params.next);

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12 bg-[#F4F6F9]">
      <AuthForm
        mode="login"
        supabaseConfigured={isSupabaseConfigured()}
        nextPath={params.next ? safeNext : undefined}
        notice={
          params.confirmed === "1"
            ? "Tautan konfirmasi sudah dibuka. Silakan masuk dengan email dan password yang tadi Anda buat untuk melanjutkan."
            : null
        }
      />
    </main>
  );
}
