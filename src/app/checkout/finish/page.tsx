import type { Metadata } from "next";
import { CheckoutFinishClient } from "@/app/checkout/finish/CheckoutFinishClient";

export const metadata: Metadata = {
  title: "Status Pembayaran",
  robots: { index: false, follow: false },
};

export default async function CheckoutFinishPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; order_id?: string; c?: string }>;
}) {
  const query = await searchParams;
  const ref = query.ref ?? query.order_id ?? null;
  return <CheckoutFinishClient gatewayRef={ref} country={query.c} />;
}
