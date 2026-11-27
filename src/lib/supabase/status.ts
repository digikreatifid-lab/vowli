export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return false;
  if (url.includes("your-project-ref.supabase.co")) return false;
  if (anonKey === "your-supabase-publishable-or-anon-key") return false;
  return true;
}
