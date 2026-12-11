import type { Metadata } from "next";
import { AuthForm } from "@/app/(auth)/AuthForm";
import { safeNextPath } from "@/lib/http/safeNextPath";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export const metadata: Metadata = {
  title: "Daftar Akun",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = params.next ? safeNextPath(params.next, "/mulai") : undefined;
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12 bg-[#F4F6F9]">
      <AuthForm mode="register" supabaseConfigured={isSupabaseConfigured()} nextPath={next} />
    </main>
  );
}
