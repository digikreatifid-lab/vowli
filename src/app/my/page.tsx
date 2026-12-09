import type { Metadata } from "next";
import { getAdminWhatsappNumber } from "@/lib/payments/mode";
import { MarketLanding } from "@/components/landing/MarketLanding";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vowli · Jemputan kahwin digital",
  description: "Jemputan kahwin digital yang elegan dalam Bahasa Melayu dengan RSVP, buku tetamu, kiraan detik dan sampul hadiah.",
};

export default function Page() {
  const whatsapp = (process.env.NEXT_PUBLIC_WHATSAPP_MY ?? "").replace(/[^0-9]/g, "") || getAdminWhatsappNumber();
  return <MarketLanding market="my" whatsapp={whatsapp} />;
}
