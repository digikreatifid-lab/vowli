import { InteractiveLandingClient } from "@/components/landing/InteractiveLandingClient";
import { LANDING_THEMES, OPENING_THEME_ID } from "@/components/landing/home/landingThemes";
import { getFeaturedPromo, getPricingSettings } from "@/lib/payments/pricingSettings";

// Harga diatur owner di /admin → Harga; halaman dibangun ulang paling lambat tiap 60 detik.
export const revalidate = 60;

/** Sabtu sekitar lima bulan dari sekarang, supaya tanggal di undangan demo tidak pernah lewat. */
function sampleDate(now: Date): string {
  const d = new Date(now.getTime() + 150 * 86_400_000);
  d.setUTCDate(d.getUTCDate() + ((6 - d.getUTCDay() + 7) % 7));
  return d.toISOString().slice(0, 10);
}

export default async function HomePage() {
  const settings = await getPricingSettings();
  const featuredPromo = await getFeaturedPromo(settings);
  return (
    <InteractiveLandingClient
      prices={settings.prices}
      featuredPromo={featuredPromo}
      themes={LANDING_THEMES}
      openingThemeId={OPENING_THEME_ID}
      openingDate={sampleDate(new Date())}
    />
  );
}
