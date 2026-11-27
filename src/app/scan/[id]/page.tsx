import type { Metadata } from "next";
import { z } from "zod";
import { ScannerClient } from "@/app/scan/[id]/ScannerClient";
import { formatCoupleNickTitle } from "@/lib/format";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/status";
import { parseInvitationContent } from "@/lib/validators";

export const metadata: Metadata = {
  title: "Scanner QR Meja Resepsionis",
  robots: { index: false, follow: false, nocache: true },
};

const idParam = z.union([z.string().uuid(), z.literal("demo-active")]);
const uuidParam = z.string().uuid();

export default async function ReceptionistScannerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ key?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  const validId = idParam.safeParse(id);
  const validKey = uuidParam.safeParse(query.key);

  if (!validId.success || !validKey.success) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-5">
        <div className="max-w-sm text-center space-y-2">
          <h1 className="text-base font-bold">Tautan Pemindai Tidak Valid</h1>
          <p className="text-xs text-slate-400">
            Pastikan panitia membuka tautan pemindai lengkap beserta parameter{" "}
            <code>?key=</code> dari pemilik undangan.
          </p>
        </div>
      </main>
    );
  }

  let coupleTitle = "Meja Tamu Vowli";

  if (
    isSupabaseConfigured() &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY !== "your-supabase-service-role-key"
  ) {
    const admin = createSupabaseAdminClient();
    const { data: inv } = await admin
      .from("invitations")
      .select("id, checkin_key, status, has_qr_checkin, content_json")
      .eq("id", validId.data)
      .eq("checkin_key", validKey.data)
      .maybeSingle();

    if (!inv || inv.status !== "active" || !inv.has_qr_checkin) {
      return (
        <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-5">
          <div className="max-w-sm text-center space-y-2">
            <h1 className="text-base font-bold">Pemindai QR Belum Diaktifkan</h1>
            <p className="text-xs text-slate-400">
              Kunci pemindai tidak cocok atau add-on Buku Tamu QR Check-in belum dibeli pada
              undangan ini.
            </p>
          </div>
        </main>
      );
    }

    const content = parseInvitationContent(inv.content_json);
    coupleTitle = formatCoupleNickTitle(content.couple, content.couple_order);
  }

  return (
    <ScannerClient
      invitationId={validId.data}
      checkinKey={validKey.data}
      coupleTitle={coupleTitle}
    />
  );
}
