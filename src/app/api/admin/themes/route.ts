import { NextResponse } from "next/server";
import { readJsonBody } from "@/lib/http/readJsonBody";
import { z } from "zod";
import { verifyAdminSession } from "@/lib/admin/requireAdmin";

const toggleThemeSchema = z.object({
  theme_id: z.string().trim().min(2).max(60),
  is_active: z.boolean(),
});

export async function PATCH(request: Request) {
  const adminCheck = await verifyAdminSession();
  if (!adminCheck.ok) {
    const status = adminCheck.reason === "unauthenticated" ? 401 : 403;
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Akses khusus pemilik platform." } },
      { status },
    );
  }

  const body: unknown = await readJsonBody(request).catch(() => null);
  const parsed = toggleThemeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Parameter tema tidak valid." } },
      { status: 400 },
    );
  }

  const { error } = await adminCheck.adminClient
    .from("themes")
    .update({ is_active: parsed.data.is_active })
    .eq("id", parsed.data.theme_id);

  if (error) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: error.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({ updated: true }, { status: 200 });
}
