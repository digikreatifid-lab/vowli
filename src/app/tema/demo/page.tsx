import type { Metadata } from "next";
import { DemoStageClient } from "@/app/tema/demo/DemoStageClient";
import { getPublicInvitationBySlug } from "@/lib/invitations/public";
import { createDefaultInvitationContent } from "@/lib/validators";

/**
 * Undangan contoh yang tampil di dalam bingkai HP di halaman depan.
 * Isinya sama dengan /citra-dimas; nama, tanggal, tamu, foto, dan tema dikirim
 * halaman depan lewat postMessage (lihat demoProtocol.ts). Tidak ada data yang disimpan.
 */
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Demo undangan",
  robots: { index: false, follow: false },
};

export default async function DemoStagePage() {
  const { invitation, initialRsvps } = await getPublicInvitationBySlug("citra-dimas");
  const content = invitation?.content_json ?? createDefaultInvitationContent({ hero_date: "2027-02-14" });
  return <DemoStageClient content={content} rsvps={initialRsvps} />;
}
