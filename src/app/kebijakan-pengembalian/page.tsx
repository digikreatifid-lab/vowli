import type { Metadata } from "next";
import { LegalPage, parseLegalLang } from "@/components/legal/LegalPage";
import { REFUND } from "@/lib/legal/content";

export const metadata: Metadata = { title: "Kebijakan Pengembalian Dana · Vowli", alternates: { canonical: "/kebijakan-pengembalian" } };

export default async function Page({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const sp = await searchParams;
  return <LegalPage doc={REFUND} lang={parseLegalLang(sp.lang)} path="/kebijakan-pengembalian" />;
}
