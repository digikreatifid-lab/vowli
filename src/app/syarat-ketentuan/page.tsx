import type { Metadata } from "next";
import { LegalPage, parseLegalLang } from "@/components/legal/LegalPage";
import { TERMS } from "@/lib/legal/content";

export const metadata: Metadata = { title: "Syarat & Ketentuan · Vowli", alternates: { canonical: "/syarat-ketentuan" } };

export default async function Page({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const sp = await searchParams;
  return <LegalPage doc={TERMS} lang={parseLegalLang(sp.lang)} path="/syarat-ketentuan" />;
}
