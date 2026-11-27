import type { InvitationContentJSON } from "@/types/invitation";

export interface TurutMengundangGroup {
  label: string;
  names: string[];
}

export interface TurutMengundangView {
  groups: TurutMengundangGroup[];
  note: string;
}

/**
 * Menyiapkan blok "Turut Mengundang" untuk tema: daftar per pihak (urut sesuai
 * urutan mempelai) plus catatan bebas lama. Mengembalikan null bila kosong/nonaktif.
 */
export function getTurutMengundangView(content: InvitationContentJSON): TurutMengundangView | null {
  const tm = content.turut_mengundang;
  if (!tm?.enabled) return null;

  const clean = (list: string[] | undefined) =>
    (list ?? []).map((name) => name.trim()).filter((name) => name.length > 0);

  const bride: TurutMengundangGroup = {
    label: `Dari Pihak ${content.couple.bride.nick.trim() || "Mempelai Wanita"}`,
    names: clean(tm.bride_side),
  };
  const groom: TurutMengundangGroup = {
    label: `Dari Pihak ${content.couple.groom.nick.trim() || "Mempelai Pria"}`,
    names: clean(tm.groom_side),
  };

  const ordered = content.couple_order === "groom_first" ? [groom, bride] : [bride, groom];
  const groups = ordered.filter((group) => group.names.length > 0);
  const note = (tm.text ?? "").trim();

  if (groups.length === 0 && !note) return null;
  return { groups, note };
}
