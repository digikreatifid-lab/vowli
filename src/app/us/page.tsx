import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isActiveMarket } from "@/lib/markets";
import { getAdminWhatsappNumber } from "@/lib/payments/mode";
import { MarketLanding } from "@/components/landing/MarketLanding";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vowli · Digital wedding invitations (US)",
  description: "Elegant digital wedding invitations in English with RSVP, guestbook, countdown and gift envelope.",
};

export default function Page() {
  if (!isActiveMarket("us")) notFound();
  const whatsapp = (process.env.NEXT_PUBLIC_WHATSAPP_US ?? "").replace(/[^0-9]/g, "") || getAdminWhatsappNumber();
  return <MarketLanding market="us" whatsapp={whatsapp} />;
}
