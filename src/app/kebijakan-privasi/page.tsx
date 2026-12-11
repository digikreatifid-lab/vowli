import type { Metadata } from "next";
import { LegalPage, parseLegalLang } from "@/components/legal/LegalPage";
import { PRIVACY } from "@/lib/legal/content";

export const metadata: Metadata = { title: "Kebijakan Privasi · Vowli", alternates: { canonical: "/kebijakan-privasi" } };

export default async function Page({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const sp = await searchParams;
  return <LegalPage doc={PRIVACY} lang={parseLegalLang(sp.lang)} path="/kebijakan-privasi" />;
}
