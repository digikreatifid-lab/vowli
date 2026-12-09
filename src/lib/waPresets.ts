import { WA_PRESETS, WA_PRESET_LABELS } from "@/lib/constants";
import type { WaPresetId } from "@/types/invitation";

type Presets = Record<WaPresetId, string>;
type Country = string | undefined | null;

const MY_LABELS: Record<WaPresetId, string> = {
  islami: "Islamik",
  formal: "Rasmi",
  santai: "Santai / Kawan",
  kristiani: "Kristian",
};
const SG_LABELS: Record<WaPresetId, string> = {
  islami: "Muslim",
  formal: "Formal",
  santai: "Casual / Friends",
  kristiani: "Christian",
};

const MY: Presets = {
  islami:
    "Assalamualaikum warahmatullahi wabarakatuh,\n\nKepada Yang Berbahagia *{{nama_tamu}}*,\n\nDengan penuh hormat, kami menjemput Tuan/Puan ke majlis perkahwinan kami *{{pasangan}}* pada {{tanggal}}.\n\nMaklumat lanjut dan pengesahan kehadiran boleh dibuat melalui pautan berikut:\n{{link}}\n\nKehadiran dan doa restu Tuan/Puan amat kami hargai.\nWassalam.",
  formal:
    "Kepada Yang Berbahagia *{{nama_tamu}}*,\n\nDengan segala hormatnya, kami menjemput Tuan/Puan ke majlis perkahwinan kami *{{pasangan}}* pada {{tanggal}}.\n\nButiran majlis dan lokasi:\n{{link}}\n\nJasa baik dan kehadiran Tuan/Puan amat kami hargai. Terima kasih.",
  santai:
    "Hai *{{nama_tamu}}*!\n\nKami (*{{pasangan}}*) nak berkahwin pada {{tanggal}}. Kami harap sangat kamu dapat datang!\n\nTengok butiran majlis dan RSVP kat sini ya:\n{{link}}",
  kristiani:
    "Salam sejahtera *{{nama_tamu}}*,\n\nDengan penuh kesyukuran, kami menjemput Tuan/Puan ke Pemberkatan dan Majlis Perkahwinan *{{pasangan}}* pada {{tanggal}}.\n\nPautan jemputan digital:\n{{link}}\n\nTuhan memberkati.",
};

const SG: Presets = {
  islami:
    "Assalamualaikum warahmatullahi wabarakatuh,\n\nDear *{{nama_tamu}}*,\n\nWith great joy, we would like to invite you to our wedding, *{{pasangan}}*, on {{tanggal}}.\n\nYou may view the details and RSVP here:\n{{link}}\n\nYour presence and doa would mean a lot to us.\nWassalam.",
  formal:
    "Dear *{{nama_tamu}}*,\n\nWe are delighted to invite you to the wedding of *{{pasangan}}* on {{tanggal}}.\n\nEvent details and location:\n{{link}}\n\nWe would be honoured by your presence. Thank you.",
  santai:
    "Hi *{{nama_tamu}}*!\n\nBig news: we (*{{pasangan}}*) are getting married on {{tanggal}}. We would love to have you there!\n\nCheck the details and RSVP here:\n{{link}}",
  kristiani:
    "Dear *{{nama_tamu}}*,\n\nWith thankful hearts, we invite you to the wedding ceremony and reception of *{{pasangan}}* on {{tanggal}}.\n\nYour digital invitation:\n{{link}}\n\nGod bless you.",
};

function isSg(c: Country) {
  return c === "sg" || c === "uk" || c === "us";
}

export function waPresetsFor(country: Country): Presets {
  if (country === "my") return MY;
  if (isSg(country)) return SG;
  return WA_PRESETS;
}

export function waPresetLabelsFor(country: Country): Record<WaPresetId, string> {
  if (country === "my") return MY_LABELS;
  if (isSg(country)) return SG_LABELS;
  return WA_PRESET_LABELS;
}

/** Pesan WA yang masih bawaan (belum disunting) ikut berganti saat negara berganti. */
export function swapWaTemplateForCountry<T extends { preset: WaPresetId; body: string }>(tpl: T, country: Country): T {
  const known = [WA_PRESETS, MY, SG].some((set) => Object.values(set).includes(tpl.body));
  if (!known) return tpl;
  return { ...tpl, body: waPresetsFor(country)[tpl.preset] ?? tpl.body };
}
