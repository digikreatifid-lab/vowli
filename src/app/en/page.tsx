import type { Metadata } from "next";
import { MarketLanding } from "@/components/landing/MarketLanding";

export const metadata: Metadata = {
  title: "Vowli · Digital wedding invitations",
  description: "Elegant digital wedding invitations in English with RSVP, guestbook, countdown and gift envelope.",
};

export default function Page() {
  return <MarketLanding market="en" />;
}
