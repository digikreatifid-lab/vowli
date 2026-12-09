import type { Metadata } from "next";
import { getAdminWhatsappNumber } from "@/lib/payments/mode";
import { MarketLanding } from "@/components/landing/MarketLanding";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vowli · دعوات زفاف رقمية",
  description: "دعوات زفاف رقمية أنيقة باللغة العربية مع تأكيد الحضور وسجل الضيوف والعد التنازلي وظرف الهدايا.",
};

export default function Page() {
  const whatsapp = (process.env.NEXT_PUBLIC_WHATSAPP_AE ?? "").replace(/[^0-9]/g, "") || getAdminWhatsappNumber();
  return <MarketLanding market="ae" whatsapp={whatsapp} />;
}
