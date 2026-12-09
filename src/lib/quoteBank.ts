import { QUOTE_BANK, RELIGION_LABELS, type QuoteBankEntry } from "@/lib/constants";
import type { ReligionCategory } from "@/types/invitation";

/** Bank kutipan per negara. Indonesia memakai QUOTE_BANK; Malaysia dalam Bahasa Melayu; Singapura dalam bahasa Inggris. */
type Bank = Record<ReligionCategory, ReadonlyArray<QuoteBankEntry>>;

const MY: Bank = {
  islam: [
    {
      ref: "( Surah Ar-Rum, ayat 21 )",
      text: '"Dan di antara tanda-tanda kekuasaan-Nya, Dia menciptakan untuk kamu pasangan daripada jenis kamu sendiri supaya kamu merasa tenteram kepadanya, dan Dia menjadikan di antara kamu perasaan kasih sayang dan belas kasihan."',
    },
    {
      ref: "( Surah Adz-Dzariyat, ayat 49 )",
      text: '"Dan Kami jadikan segala sesuatu berpasang-pasangan supaya kamu mengingati (kebesaran Allah)."',
    },
    {
      ref: "( Surah Al-Furqan, ayat 74 )",
      text: '"Ya Tuhan kami, kurniakanlah kepada kami pasangan dan zuriat keturunan sebagai penyejuk mata, dan jadikanlah kami imam bagi orang-orang yang bertakwa."',
    },
    {
      ref: "( Doa Pengantin )",
      text: '"Barakallahu laka wa baraka \'alaika wa jama\'a bainakuma fi khair. Semoga Allah memberkati kamu berdua dan menyatukan kamu dalam kebaikan."',
    },
  ],
  kristen: [
    {
      ref: "( Matius 19:6 )",
      text: '"Mereka bukan lagi dua, tetapi satu. Oleh itu, apa yang telah disatukan oleh Tuhan, janganlah diceraikan oleh manusia."',
    },
    {
      ref: "( 1 Korintus 13:4-7 )",
      text: '"Kasih itu sabar dan murah hati; kasih tidak cemburu. Kasih menanggung segala sesuatu, percaya segala sesuatu, mengharapkan segala sesuatu, sabar dalam segala hal."',
    },
    {
      ref: "( Pengkhutbah 4:9 )",
      text: '"Berdua lebih baik daripada seorang diri, kerana mereka mendapat upah yang baik atas jerih payah mereka."',
    },
  ],
  katolik: [
    {
      ref: "( Markus 10:9 )",
      text: '"Oleh itu, apa yang telah disatukan oleh Tuhan, janganlah diceraikan oleh manusia."',
    },
    {
      ref: "( Kolose 3:14 )",
      text: '"Dan di atas semuanya ini, kenakanlah kasih, yang mengikat semuanya menjadi satu dalam kesempurnaan."',
    },
  ],
  hindu: [
    {
      ref: "( Rigveda X.85.42 )",
      text: '"Semoga pasangan pengantin ini tidak terpisah, dikurniakan umur panjang, dan hidup bahagia bersama anak cucu di rumah mereka."',
    },
    {
      ref: "( Restu Pernikahan )",
      text: '"Semoga kasih sayang dan keharmonian sentiasa menyertai langkah kalian berdua dalam melayari bahtera rumah tangga."',
    },
  ],
  buddha: [
    {
      ref: "( Dhammapada 204 )",
      text: '"Kesihatan adalah anugerah terbesar, kepuasan adalah kekayaan terbesar, kepercayaan adalah saudara yang terbaik, dan Nibbana adalah kebahagiaan yang tertinggi."',
    },
    {
      ref: "( Sigalovada Sutta )",
      text: '"Suami dan isteri hendaklah saling menghormati, setia, saling menyokong, serta menjaga keharmonian rumah tangga dengan penuh kasih sayang."',
    },
  ],
  umum: [
    {
      ref: "( Petikan Perkahwinan )",
      text: '"Cinta bukan sekadar saling memandang, tetapi melihat bersama ke arah yang sama untuk selama-lamanya."',
    },
    {
      ref: "( Petikan Perkahwinan )",
      text: '"Dua hati, satu langkah, dan satu janji untuk saling menjaga dalam setiap musim kehidupan."',
    },
    {
      ref: "( Restu Keluarga )",
      text: '"Semoga rumah tangga yang dibina sentiasa dilimpahi kasih sayang, kesabaran dan keberkatan."',
    },
  ],
};

const SG: Bank = {
  islam: [
    {
      ref: "( Surah Ar-Rum 30:21 )",
      text: '"And among His signs is that He created for you mates from among yourselves, that you may find tranquillity in them; and He placed between you affection and mercy."',
    },
    {
      ref: "( Surah Adh-Dhariyat 51:49 )",
      text: '"And of all things We created two mates; perhaps you will remember."',
    },
    {
      ref: "( Wedding Dua )",
      text: '"Barakallahu laka wa baraka \'alaika wa jama\'a bainakuma fi khair. May Allah bless you both and bring you together in goodness."',
    },
  ],
  kristen: [
    {
      ref: "( Matthew 19:6 )",
      text: '"So they are no longer two, but one. Therefore what God has joined together, let no one separate."',
    },
    {
      ref: "( 1 Corinthians 13:4-7 )",
      text: '"Love is patient, love is kind. It does not envy, it does not boast. It always protects, always trusts, always hopes, always perseveres."',
    },
    {
      ref: "( Ecclesiastes 4:9 )",
      text: '"Two are better than one, because they have a good return for their labour."',
    },
  ],
  katolik: [
    {
      ref: "( Mark 10:9 )",
      text: '"Therefore what God has joined together, let no one separate."',
    },
    {
      ref: "( Colossians 3:14 )",
      text: '"And over all these virtues put on love, which binds them all together in perfect unity."',
    },
  ],
  hindu: [
    {
      ref: "( Rigveda X.85.42 )",
      text: '"May you both remain together and never be parted; may you enjoy a long life, rejoicing in your home with your children and grandchildren."',
    },
    {
      ref: "( Wedding Blessing )",
      text: '"May love and harmony always walk beside you as you begin this new journey together."',
    },
  ],
  buddha: [
    {
      ref: "( Dhammapada 204 )",
      text: '"Health is the greatest gift, contentment the greatest wealth, trust the best of kin, and Nibbana the highest bliss."',
    },
    {
      ref: "( Sigalovada Sutta )",
      text: '"A husband and wife should honour one another, stay faithful, support each other, and keep their home in harmony with loving-kindness."',
    },
  ],
  umum: [
    {
      ref: "( On Marriage )",
      text: '"Love is not merely gazing at each other, but looking together in the same direction, for all time."',
    },
    {
      ref: "( On Marriage )",
      text: '"Two hearts, one path, and one promise to care for each other through every season of life."',
    },
    {
      ref: "( Chinese Wedding Blessing )",
      text: '"百年好合 (bǎi nián hǎo hé): may your union be blessed with a hundred years of harmony."',
    },
  ],
};

const LABELS_MY: Record<ReligionCategory, string> = {
  islam: "Islam",
  kristen: "Kristian",
  katolik: "Katolik",
  hindu: "Hindu",
  buddha: "Buddha",
  umum: "Umum / Puisi",
};
const LABELS_SG: Record<ReligionCategory, string> = {
  islam: "Islam",
  kristen: "Christian",
  katolik: "Catholic",
  hindu: "Hindu",
  buddha: "Buddhist",
  umum: "General / Poetic",
};

type Country = string | undefined | null;

export function quoteBankFor(country: Country): Bank {
  if (country === "my") return MY;
  if (country === "sg" || country === "uk" || country === "us") return SG;
  return QUOTE_BANK;
}

export function religionLabelsFor(country: Country): Record<ReligionCategory, string> {
  if (country === "my") return LABELS_MY;
  if (country === "sg" || country === "uk" || country === "us") return LABELS_SG;
  return RELIGION_LABELS;
}

/** Judul bawaan "( Kutipan Pernikahan )" dan sejenisnya dipakai juga sebagai penanda teks bawaan. */
function isBankQuote(text: string, ref: string): boolean {
  for (const bank of [QUOTE_BANK, MY, SG]) {
    for (const list of Object.values(bank)) {
      if (list.some((q) => q.text === text && q.ref === ref)) return true;
    }
  }
  return false;
}

/**
 * Saat negara berubah, kutipan yang masih berasal dari bank (belum disunting pelanggan) diganti
 * dengan padanan pertama dari bank negara baru pada agama yang sama. Kutipan buatan sendiri tidak disentuh.
 */
export function swapQuoteForCountry<T extends { text: string; ref: string; religion: ReligionCategory }>(
  quote: T,
  country: Country,
): T {
  if (!isBankQuote(quote.text, quote.ref)) return quote;
  const first = quoteBankFor(country)[quote.religion]?.[0];
  return first ? { ...quote, text: first.text, ref: first.ref } : quote;
}
