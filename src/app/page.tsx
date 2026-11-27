import { InteractiveLandingClient } from "@/components/landing/InteractiveLandingClient";
import { getFeaturedPromo, getPricingSettings } from "@/lib/payments/pricingSettings";

// Harga diatur owner di /admin → Harga; halaman dibangun ulang paling lambat tiap 60 detik.
export const revalidate = 60;

export default async function HomePage() {
  const settings = await getPricingSettings();
  const featuredPromo = await getFeaturedPromo(settings);
  return <InteractiveLandingClient prices={settings.prices} featuredPromo={featuredPromo} />;
}
