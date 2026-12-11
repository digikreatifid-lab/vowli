import type { InvitationContentJSON } from "@/types/invitation";
import type { ThemeRsvpEntry } from "@/themes/types";
import { applyCountryProfile, type CountryCode } from "@/lib/countryProfiles";

interface DemoLocale {
  bride: { nick: string; full: string; parents: string; ig: string };
  groom: { nick: string; full: string; parents: string; ig: string };
  venue: string;
  address: string;
  maps: string;
  times: { akad: string; resepsi: string };
  quote: { text: string; ref: string; religion: InvitationContentJSON["quote"]["religion"] };
  chapters: { title: string; body: string }[];
  bank: { bank: string; holder: string; number: string };
  ogDescription: string;
  rsvps: { name: string; message: string }[];
}

const LOCALES: Record<Exclude<CountryCode, "id">, DemoLocale> = {
  my: {
    bride: { nick: "Aina", full: "Aina Sofea binti Rahman", parents: "Anak sulung kepada Encik Rahman Ismail & Puan Salmah Yusof", ig: "@ainasofea" },
    groom: { nick: "Hafiz", full: "Muhammad Hafiz bin Azman", parents: "Anak kedua kepada Encik Azman Hashim & Puan Rohana Ali", ig: "@hafizirfan" },
    venue: "Dewan Seri Melati",
    address: "Jalan Ampang, 50450 Kuala Lumpur",
    maps: "https://maps.google.com/?q=Kuala+Lumpur",
    times: { akad: "10:00 pagi - 12:00 tengah hari", resepsi: "11:30 pagi - 4:00 petang" },
    quote: {
      text: '"Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan-pasangan dari jenismu sendiri, supaya kamu berasa tenteram kepadanya, dan dijadikan-Nya di antara kamu rasa kasih dan sayang."',
      ref: "( Surah Ar-Rum : 21 )",
      religion: "islam",
    },
    chapters: [
      { title: "PERTEMUAN PERTAMA", body: "Kami bertemu di kampus pada tahun 2019, dan sejak itu persahabatan kami semakin akrab." },
      { title: "LAMARAN", body: "Bersama kedua-dua keluarga, kami mengikat niat suci menuju alam perkahwinan." },
    ],
    bank: { bank: "MAYBANK", holder: "Aina Sofea binti Rahman", number: "5140 1234 5678" },
    ogDescription: "Ahad, 14 Februari 2027 · Dewan Seri Melati, Kuala Lumpur.",
    rsvps: [
      { name: "Keluarga Encik Faizal", message: "Tahniah Aina & Hafiz! Semoga bahagia hingga ke syurga." },
      { name: "Dr. Nadia Karim", message: "Ikut gembira dengan berita ini. Jumpa di majlis nanti!" },
      { name: "Sahabat Kampus", message: "Doa terbaik untuk kalian berdua. Semoga menjadi keluarga sakinah." },
    ],
  },
  uk: {
    bride: { nick: "Emily", full: "Emily Rose Carter", parents: "Daughter of Mr Richard & Mrs Helen Carter", ig: "@emilyrosecarter" },
    groom: { nick: "James", full: "James Alexander Hughes", parents: "Son of Mr David & Mrs Sarah Hughes", ig: "@jamesahughes" },
    venue: "The Willow Orangery",
    address: "12 Garden Lane, London W8 5QA",
    maps: "https://maps.google.com/?q=London",
    times: { akad: "2:00 PM - 3:00 PM", resepsi: "4:00 PM - Late" },
    quote: {
      text: '"Whatever our souls are made of, his and mine are the same."',
      ref: "( Emily Brontë )",
      religion: "umum",
    },
    chapters: [
      { title: "HOW WE MET", body: "We met at a friend's birthday in the autumn of 2019 and have been inseparable since." },
      { title: "THE PROPOSAL", body: "On a quiet evening by the river, with both families close by, we said yes to forever." },
    ],
    bank: { bank: "BARCLAYS", holder: "Emily Carter", number: "20-45-67 / 12345678" },
    ogDescription: "Sunday, 14 February 2027 · The Willow Orangery, London.",
    rsvps: [
      { name: "Tom & Sarah", message: "Congratulations Emily & James! Cannot wait to celebrate with you." },
      { name: "Dr. Priya Shah", message: "So happy for you both. See you on the dance floor!" },
      { name: "The Carter Family", message: "Wishing you a lifetime of love and laughter." },
    ],
  },
  sg: {
    bride: { nick: "Rachel", full: "Rachel Tan Mei Ling", parents: "Daughter of Mr Tan Kok Wei & Mrs Lim Siew Hoon", ig: "@racheltanml" },
    groom: { nick: "Daniel", full: "Daniel Lim Jun Hao", parents: "Son of Mr Lim Boon Teck & Mrs Chua Mei Fong", ig: "@daniellimjh" },
    venue: "The Garden Pavilion",
    address: "1 Marina Gardens Drive, Singapore 018953",
    maps: "https://maps.google.com/?q=Singapore",
    times: { akad: "11:00 AM - 12:00 PM", resepsi: "6:30 PM - 10:30 PM" },
    quote: {
      text: '"Love does not consist of gazing at each other, but in looking outward together in the same direction."',
      ref: "( Antoine de Saint-Exupéry )",
      religion: "umum",
    },
    chapters: [
      { title: "HOW WE MET", body: "We met through mutual friends in 2018 and bonded over late-night supper runs." },
      { title: "THE PROPOSAL", body: "On a quiet evening by the bay, with the skyline glowing, we said yes to forever." },
    ],
    bank: { bank: "DBS", holder: "Rachel Tan", number: "PayNow 9123 4567 / DBS 012-345678-9" },
    ogDescription: "Saturday, 14 February 2027 · The Garden Pavilion, Singapore.",
    rsvps: [
      { name: "Auntie Linda", message: "Congratulations Rachel & Daniel! Wishing you a lifetime of happiness." },
      { name: "Marcus & Jia Yi", message: "So happy for you both. See you at the banquet!" },
      { name: "The Tan Family", message: "Blessings and love to you both." },
    ],
  },
  us: {
    bride: { nick: "Olivia", full: "Olivia Grace Bennett", parents: "Daughter of Mr. Michael & Mrs. Karen Bennett", ig: "@oliviagbennett" },
    groom: { nick: "Ethan", full: "Ethan Michael Brooks", parents: "Son of Mr. Robert & Mrs. Linda Brooks", ig: "@ethanmbrooks" },
    venue: "The Magnolia Estate",
    address: "420 Maple Avenue, Charleston, SC 29401",
    maps: "https://maps.google.com/?q=Charleston+SC",
    times: { akad: "4:00 PM - 5:00 PM", resepsi: "6:00 PM - 11:00 PM" },
    quote: {
      text: '"How do I love thee? Let me count the ways."',
      ref: "( Elizabeth Barrett Browning )",
      religion: "umum",
    },
    chapters: [
      { title: "HOW WE MET", body: "We met at a coffee shop in the fall of 2019, and we have been inseparable ever since." },
      { title: "THE PROPOSAL", body: "On a quiet evening on the porch, surrounded by family, we said yes to forever." },
    ],
    bank: { bank: "CHASE", holder: "Olivia Bennett", number: "Routing 021000021 / Acct 000123456789" },
    ogDescription: "Sunday, February 14, 2027 · The Magnolia Estate, Charleston.",
    rsvps: [
      { name: "The Johnson Family", message: "Congratulations Olivia & Ethan! We can't wait to celebrate with you." },
      { name: "Dr. Maria Lopez", message: "So happy for you both. See you on the dance floor!" },
      { name: "College Friends", message: "Wishing you a lifetime of love and laughter." },
    ],
  },
  ae: {
    bride: { nick: "ليلى", full: "ليلى محمد الكعبي", parents: "ابنة السيد محمد الكعبي والسيدة مريم الشامسي", ig: "@layla.alk" },
    groom: { nick: "عمر", full: "عمر خالد المنصوري", parents: "ابن السيد خالد المنصوري والسيدة فاطمة النعيمي", ig: "@omar.almansoori" },
    venue: "قاعة اللؤلؤة",
    address: "شارع الشيخ زايد، دبي",
    maps: "https://maps.google.com/?q=Dubai",
    times: { akad: "٦:٠٠ مساءً - ٧:٠٠ مساءً", resepsi: "٨:٠٠ مساءً - ١٢:٠٠ منتصف الليل" },
    quote: {
      text: '"وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً"',
      ref: "( سورة الروم : 21 )",
      religion: "islam",
    },
    chapters: [
      { title: "اللقاء الأول", body: "التقينا لأول مرة في عام 2019، ومنذ ذلك اليوم أصبحنا أقرب من أي وقت مضى." },
      { title: "الخطوبة", body: "بحضور العائلتين الكريمتين، اتفقنا على بدء حياتنا معًا بإذن الله." },
    ],
    bank: { bank: "EMIRATES NBD", holder: "Layla Mohammed Alkaabi", number: "AE07 0331 2345 6789 0123 456" },
    ogDescription: "الأحد، ١٤ فبراير ٢٠٢٧ · قاعة اللؤلؤة، دبي.",
    rsvps: [
      { name: "عائلة الشامسي", message: "مبارك لكما ليلى وعمر! بارك الله لكما وبارك عليكما." },
      { name: "د. سارة النعيمي", message: "ألف مبروك، نتمنى لكما حياة سعيدة مليئة بالمحبة." },
      { name: "أصدقاء العائلة", message: "نسأل الله أن يجمع بينكما في خير." },
    ],
  },
};

/** Isi contoh (demo) undangan menurut negara: nama, tempat, ayat, kisah, hadiah, dan ucapan tamu. */
export function localizeDemoContent(
  content: InvitationContentJSON,
  country: CountryCode,
): InvitationContentJSON {
  if (country === "id") return content;
  const L = LOCALES[country];
  const c = applyCountryProfile(content, country);
  return {
    ...c,
    couple: {
      bride: { ...c.couple.bride, ...L.bride },
      groom: { ...c.couple.groom, ...L.groom },
    },
    meta: {
      ...c.meta,
      og_title: COUNTRY_TITLE[country](L.bride.nick, L.groom.nick),
      og_description: L.ogDescription,
    },
    quote: { ...c.quote, ...L.quote },
    events: c.events.map((ev) => ({
      ...ev,
      venue: L.venue,
      address: L.address,
      maps_url: L.maps,
      time: ev.id === "akad" ? L.times.akad : ev.id === "resepsi" ? L.times.resepsi : ev.time,
    })),
    love_story: { ...c.love_story, chapters: L.chapters },
    gifts: {
      ...c.gifts,
      banks: [L.bank],
      physical_kado: { enabled: false, name: "", address: "" },
      personal_qris: { enabled: false, image_url: null },
    },
    sections: { ...c.sections, gift: true },
  };
}

const COUNTRY_TITLE: Record<Exclude<CountryCode, "id">, (b: string, g: string) => string> = {
  my: (b, g) => `Jemputan Perkahwinan ${b} & ${g}`,
  uk: (b, g) => `Wedding Invitation ${b} & ${g}`,
  us: (b, g) => `Wedding Invitation ${b} & ${g}`,
  ae: (b, g) => `دعوة زفاف ${b} و${g}`,
  sg: (b, g) => `Wedding Invitation of ${b} & ${g}`,
};

export function localizeDemoRsvps(
  rsvps: ThemeRsvpEntry[],
  country: CountryCode,
): ThemeRsvpEntry[] {
  if (country === "id") return rsvps;
  const L = LOCALES[country];
  return rsvps.map((r, i) => {
    const s = L.rsvps[i % L.rsvps.length]!;
    return { ...r, guest_name: s.name, message: s.message };
  });
}
