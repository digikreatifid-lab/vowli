import type { Metadata } from "next";
import { MarketLanding } from "@/components/landing/MarketLanding";

export const metadata: Metadata = {
  title: "Vowli · دعوات زفاف رقمية",
  description: "دعوات زفاف رقمية أنيقة باللغة العربية مع تأكيد الحضور وسجل الضيوف والعد التنازلي وظرف الهدايا.",
};

export default function Page() {
  return <MarketLanding market="ae" />;
}
