import type { Metadata } from "next";
import { getAdminWhatsappNumber } from "@/lib/payments/mode";
import { MarketLanding } from "@/components/landing/MarketLanding";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vowli · Digital wedding invitations (Singapore)",
  description: "Elegant digital wedding invitations in English with RSVP, guestbook, countdown and gift envelope.",
};

export default function Page() {
  const whatsapp = (process.env.NEXT_PUBLIC_WHATSAPP_SG ?? "").replace(/[^0-9]/g, "") || getAdminWhatsappNumber();
  return <MarketLanding market="sg" whatsapp={whatsapp} />;
}
