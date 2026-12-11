import type { Metadata } from "next";
import { CountryAuthPage, type CountryAuthParams } from "@/components/auth/CountryAuthPage";
import { makeAuthT } from "@/lib/i18n/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: makeAuthT("us")("Masuk Studio"),
  robots: { index: false },
};

export default function Page({ searchParams }: { searchParams: Promise<CountryAuthParams> }) {
  return <CountryAuthPage country="us" mode="login" searchParams={searchParams} />;
}
