import { notFound, redirect } from "next/navigation";
import { isActiveMarket } from "@/lib/markets";

export const dynamic = "force-dynamic";

/** Pintu masuk builder per negara: mengunci negara undangan. */
export default async function StartPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string; voucher?: string; w?: string; p?: string }>;
}) {
  if (!isActiveMarket("ae")) notFound();
  const sp = await searchParams;
  const qs = new URLSearchParams({ country: "ae" });
  for (const k of ["theme", "voucher", "w", "p"] as const) if (sp[k]) qs.set(k, sp[k]!);
  redirect(`/mulai?${qs.toString()}`);
}
