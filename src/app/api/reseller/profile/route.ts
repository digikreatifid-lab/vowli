import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { sanitizePlainText } from "@/lib/validators";

const updateResellerBrandingSchema = z.object({
  brand_name: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(2, "Nama brand WO minimal 2 karakter.").max(100)),
  wa_number: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().max(60))
    .nullable()
    .optional(),
  logo_url: z.string().url().max(2048).nullable().optional(),
});

function isAllowedResellerLogoUrl(logoUrl: string | null | undefined, userId: string): boolean {
  if (!logoUrl) return true;
  const r2Base = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "").replace(/\/+$/, "");
  if (!r2Base) return logoUrl.startsWith("https://");
  return logoUrl.startsWith(`${r2Base}/resellers/${userId}/logo/`);
}

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "SUPABASE_NOT_CONFIGURED", message: "Mode lokal aktif." } },
      { status: 503 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "Silakan masuk terlebih dahulu." } },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Payload JSON tidak valid." } },
      { status: 400 },
    );
  }

  const parsed = updateResellerBrandingSchema.safeParse(body);
  if (!parsed.success) {
    const firstMsg = parsed.error.issues[0]?.message ?? "Profil brand WO tidak valid.";
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: firstMsg } },
      { status: 400 },
    );
  }

  if (!isAllowedResellerLogoUrl(parsed.data.logo_url, user.id)) {
    return NextResponse.json(
      {
        error: {
          code: "UNTRUSTED_LOGO_URL",
          message: "Logo hanya boleh berasal dari bucket penyimpanan resmi akun Anda.",
        },
      },
      { status: 400 },
    );
  }

  // Pastikan baris reseller_profiles tersedia sebelum update branding (tanpa mengubah quota_balance)
  const admin = createSupabaseAdminClient();
  await admin
    .from("reseller_profiles")
    .upsert(
      {
        user_id: user.id,
        brand_name: parsed.data.brand_name,
        wa_number: parsed.data.wa_number ?? null,
        logo_url: parsed.data.logo_url ?? null,
      },
      { onConflict: "user_id" },
    );

  return NextResponse.json({ saved: true }, { status: 200 });
}
