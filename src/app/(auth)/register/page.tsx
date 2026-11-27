import type { Metadata } from "next";
import { AuthForm } from "@/app/(auth)/AuthForm";
import { isSupabaseConfigured } from "@/lib/supabase/status";

export const metadata: Metadata = {
  title: "Daftar Akun",
};

export default function RegisterPage() {
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12 bg-[#F4F6F9]">
      <AuthForm mode="register" supabaseConfigured={isSupabaseConfigured()} />
    </main>
  );
}
