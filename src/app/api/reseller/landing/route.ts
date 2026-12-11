import { NextResponse } from "next/server";
import { z } from "zod";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { RESERVED_SLUGS } from "@/lib/constants";
import { sanitizePlainText, sanitizeSlug } from "@/lib/validators";
import { THEME_REGISTRY } from "@/themes/registry";

const schema = z.object({
  enabled: z.boolean(),
  slug: z.string().max(80).transform(sanitizeSlug),
  tagline: z.string().transform(sanitizePlainText).pipe(z.string().max(200)),
  themes: z.array(z.string().max(60)).max(60),
});

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) return fail(503, "SUPABASE_NOT_CONFIGURED", "Mode lokal aktif.");

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "UNAUTHENTICATED", "Silakan masuk terlebih dahulu.");

  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return fail(400, "INVALID_JSON", "Payload JSON tidak valid.");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail(400, "VALIDATION_ERROR", "Data halaman landing tidak valid.");

  const { enabled, slug, tagline } = parsed.data;
  const themes = [...new Set(parsed.data.themes)].filter((id) => id in THEME_REGISTRY);

  if (enabled || slug) {
    if (slug.length < 3 || slug.length > 40) {
      return fail(400, "SLUG_INVALID", "Alamat halaman 3 sampai 40 karakter (huruf kecil, angka, tanda hubung).");
    }
    if (RESERVED_SLUGS.has(slug)) {
      return fail(400, "SLUG_RESERVED", "Alamat itu dipakai sistem. Coba nama lain.");
    }
  }

  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin
    .from("reseller_profiles")
    .select("user_id, wa_number")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile) {
    return fail(403, "NOT_RESELLER", "Halaman landing hanya untuk akun WO. Beli paket kuota WO terlebih dahulu.");
  }
  if (enabled && !(profile.wa_number ?? "").trim()) {
    return fail(400, "CONTACT_REQUIRED", "Isi nomor WhatsApp atau Instagram di Identitas brand dulu.");
  }

  const { error } = await admin
    .from("reseller_profiles")
    .update({
      landing_enabled: enabled,
      landing_slug: slug || null,
      landing_tagline: tagline,
      landing_themes: themes,
    })
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23505") return fail(409, "SLUG_TAKEN", "Alamat itu sudah dipakai WO lain. Coba nama lain.");
    return fail(500, "SAVE_FAILED", "Gagal menyimpan. Coba lagi.");
  }
  return NextResponse.json({ saved: true, slug: slug || null }, { status: 200 });
}
