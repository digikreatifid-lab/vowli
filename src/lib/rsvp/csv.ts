export interface RsvpCsvRowInput {
  guest_name: string;
  attendance: string;
  pax: number;
  message: string;
  is_hidden: boolean;
  dietary?: string | null;
  created_at?: string;
}

function escapeCsvCell(value: string): string {
  const safeFormula = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safeFormula.replace(/"/g, '""')}"`;
}

/**
 * Menghasilkan teks CSV RFC-4180 ber-BOM UTF-8 dengan kolom wajib `Jumlah_Pax`
 * untuk rekapitulasi katering & meja resepsionis.
 */
export function buildRsvpCsvContent(rows: ReadonlyArray<RsvpCsvRowInput>): string {
  const header = ["Nama", "Status", "Jumlah_Pax", "Ucapan", "Tersembunyi", "Pilihan_Makanan", "Waktu_Kirim"];
  const lines = [
    header.map(escapeCsvCell).join(","),
    ...rows.map((r) =>
      [
        r.guest_name,
        r.attendance,
        String(Math.max(1, r.pax || 1)),
        r.message,
        r.is_hidden ? "Ya" : "Tidak",
        r.dietary ?? "",
        r.created_at ?? "",
      ]
        .map(escapeCsvCell)
        .join(","),
    ),
  ];

  return `\uFEFF${lines.join("\n")}`;
}
