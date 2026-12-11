import type { Metadata } from "next";
import { AturPasswordForm } from "@/app/atur-password/AturPasswordForm";
import { parseCountry } from "@/lib/countryProfiles";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export const metadata: Metadata = {
  title: "Atur Password Baru",
  robots: { index: false },
};

export default async function AturPasswordPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const params = await searchParams;
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12 bg-[#F4F6F9]">
      <AturPasswordForm supabaseConfigured={isSupabaseConfigured()} country={parseCountry(params.c)} />
    </main>
  );
}
