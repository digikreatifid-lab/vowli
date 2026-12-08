import type { Metadata } from "next";
import { MarketLanding } from "@/components/landing/MarketLanding";

export const metadata: Metadata = {
  title: "Vowli · Jemputan kahwin digital",
  description: "Jemputan kahwin digital yang elegan dalam Bahasa Melayu dengan RSVP, buku tetamu, kiraan detik dan sampul hadiah.",
};

export default function Page() {
  return <MarketLanding market="my" />;
}
