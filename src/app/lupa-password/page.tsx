import type { Metadata } from "next";
import { LupaPasswordForm } from "@/app/lupa-password/LupaPasswordForm";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export const metadata: Metadata = {
  title: "Lupa Password",
  robots: { index: false },
};

export default async function LupaPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  const params = await searchParams;
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12 bg-[#F4F6F9]">
      <LupaPasswordForm supabaseConfigured={isSupabaseConfigured()} expired={params.expired === "1"} />
    </main>
  );
}
