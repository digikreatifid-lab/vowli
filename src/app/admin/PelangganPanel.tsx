"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Stage = "no_invitation" | "draft" | "pending" | "active" | "expired";

interface Customer {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  country: string;
  paid_foreign: string[];
  role: string;
  created_at: string;
  invitations: number;
  paid_total: number;
  stage: Stage;
}

const STAGE_LABEL: Record<Stage, string> = {
  no_invitation: "Belum buat undangan",
  draft: "Draf, belum bayar",
  pending: "Menunggu konfirmasi bayar",
  active: "Sudah bayar",
  expired: "Kedaluwarsa",
};

const STAGE_TONE: Record<Stage, string> = {
  no_invitation: "bg-slate-100 text-slate-700 border-slate-200",
  draft: "bg-rose-50 text-rose-800 border-rose-200",
  pending: "bg-amber-50 text-amber-900 border-amber-200",
  active: "bg-emerald-50 text-emerald-800 border-emerald-200",
  expired: "bg-slate-100 text-slate-700 border-slate-200",
};

const COUNTRY_LABEL: Record<string, string> = { id: "Indonesia", my: "Malaysia", sg: "Singapura", uk: "Inggris", us: "Amerika", ae: "UEA" };
const COUNTRY_ISO: Record<string, string> = { id: "ID", my: "MY", sg: "SG", uk: "GB", us: "US", ae: "AE" };
const COUNTRY_CC: Record<string, string> = { id: "62", my: "60", sg: "65", uk: "44", us: "1", ae: "971" };
const COUNTRY_PREFIX: Record<string, string> = { id: "", my: "/my", sg: "/sg", uk: "/en", us: "/us", ae: "/ae" };

function waLink(raw: string, text: string, country = "id"): string {
  let n = raw.replace(/[^0-9]/g, "");
  const cc = COUNTRY_CC[country] ?? "62";
  // Nomor yang diawali 0 memakai kode negara pelanggan; nomor yang sudah berkode negara dibiarkan.
  if (n.startsWith("0")) n = `${cc}${n.slice(1)}`;
  else if (country === "sg" && /^[89]\d{7}$/.test(n)) n = `65${n}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

function csvCell(v: string | number): string {
  // Cegah formula injection saat file dibuka di Excel/Sheets: buang = + - @ di depan teks.
  const t = typeof v === "number" ? String(v) : v.replace(/^[\s=+\-@\t\r]+/, "");
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

/** CSV siap unggah ke Meta Custom Audience (email, phone, fn, ln, country, value). */
function buildAudienceCsv(rows: Customer[], withValue: boolean): string {
  const header = withValue ? "email,phone,fn,ln,country,value" : "email,phone,fn,ln,country";
  const lines = rows.map((c) => {
    const parts = (c.name || "").trim().split(/\s+/).filter(Boolean);
    const fn = parts[0] ?? "";
    const ln = parts.slice(1).join(" ");
    const cells: Array<string | number> = [
      (c.email ?? "").trim().toLowerCase(),
      (c.phone ?? "").replace(/[^0-9]/g, ""),
      fn.toLowerCase(),
      ln.toLowerCase(),
      COUNTRY_ISO[c.country] ?? "ID",
    ];
    if (withValue) cells.push(c.paid_total);
    return cells.map(csvCell).join(",");
  });
  return `\uFEFF${[header, ...lines].join("\r\n")}\r\n`;
}

function downloadCsv(filename: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function followUpText(c: Customer): string {
  const first = (c.name || "Kak").split(/\s+/)[0];
  const url = typeof window !== "undefined" ? window.location.origin : "https://vowli.art";
  if (c.country === "my") {
    return `Helo ${first}, terima kasih kerana mendaftar di Vowli. Ada apa-apa yang boleh kami bantu untuk jemputan anda? Anda boleh mula sendiri di ${url}/my/start atau hantar maklumat dan foto melalui WhatsApp ini, kami akan bantu.`;
  }
  if (c.country !== "id") {
    return `Hi ${first}, thanks for signing up with Vowli. Is there anything we can help with for your invitation? You can start on your own at ${url}${COUNTRY_PREFIX[c.country] ?? ""}/start, or send your details and photos here on WhatsApp and we will help.`;
  }
  if (c.stage === "no_invitation") {
    return `Halo ${first}, terima kasih sudah mendaftar di Vowli. Ada yang bisa kami bantu untuk membuat undangannya? Kakak tinggal kirim data dan foto lewat chat ini, kami bantu buatkan. Atau mulai sendiri di ${url}/mulai`;
  }
  if (c.stage === "draft") {
    return `Halo ${first}, undangan Kakak di Vowli sudah tersimpan sebagai draf. Kalau sudah siap disebar, tinggal lanjut aktivasi di ${url}/dashboard. Ada yang ingin dibantu atau diubah?`;
  }
  if (c.stage === "pending") {
    return `Halo ${first}, kami melihat tagihan undangan Kakak sudah dibuat. Jika sudah transfer, mohon kirim bukti bayarnya di chat ini agar langsung kami aktifkan.`;
  }
  if (c.stage === "expired") {
    return `Halo ${first}, masa aktif undangan Kakak di Vowli sudah berakhir. Mau diperpanjang? Kami bantu prosesnya.`;
  }
  return `Halo ${first}, terima kasih sudah memakai Vowli. Jika ada yang ingin ditambah di undangannya, kabari kami ya.`;
}

export function PelangganPanel() {
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | Stage | "no_phone">("all");
  const [query, setQuery] = useState("");
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [editing, setEditing] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState("");
  const [resetResult, setResetResult] = useState<{ email: string; password: string; country: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/pelanggan", { cache: "no-store" });
      const json = (await res.json().catch(() => ({}))) as { customers?: Customer[]; error?: { message?: string } };
      if (!res.ok || !json.customers) {
        setError(json.error?.message ?? "Daftar pelanggan belum bisa dimuat.");
        return;
      }
      setError(null);
      setCustomers(json.customers);
    } catch {
      setError("Daftar pelanggan belum bisa dimuat.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const c: Record<Stage | "no_phone", number> = {
      no_invitation: 0,
      draft: 0,
      pending: 0,
      active: 0,
      expired: 0,
      no_phone: 0,
    };
    for (const x of customers ?? []) {
      c[x.stage] += 1;
      if (!x.phone) c.no_phone += 1;
    }
    return c;
  }, [customers]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (customers ?? []).filter((c) => {
      if (countryFilter !== "all" && c.country !== countryFilter) return false;
      if (filter === "no_phone" ? Boolean(c.phone) : filter !== "all" && c.stage !== filter) return false;
      if (!q) return true;
      return [c.name, c.email, c.phone].filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
    });
  }, [customers, filter, query, countryFilter]);

  const countryCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of customers ?? []) m.set(c.country, (m.get(c.country) ?? 0) + 1);
    return m;
  }, [customers]);

  async function patch(body: Record<string, unknown>, id: string) {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/pelanggan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => ({}))) as { password?: string; email?: string | null; country?: string; error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Gagal menyimpan.");
        return null;
      }
      setError(null);
      return json;
    } finally {
      setBusyId(null);
    }
  }

  const input =
    "w-full min-h-11 rounded-control border border-vowli-line bg-white px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal";

  const chips: ReadonlyArray<readonly [typeof filter, string]> = [
    ["all", `Semua (${customers?.length ?? 0})`],
    ["no_invitation", `Belum buat undangan (${counts.no_invitation})`],
    ["draft", `Draf, belum bayar (${counts.draft})`],
    ["pending", `Menunggu konfirmasi (${counts.pending})`],
    ["active", `Sudah bayar (${counts.active})`],
    ["no_phone", `Tanpa nomor WA (${counts.no_phone})`],
  ];

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Pelanggan</h2>
        <p className="text-sm text-vowli-muted mt-1">
          Semua pendaftar beserta tahapnya, untuk di-follow up lewat WhatsApp. Nomor WA diisi pendaftar saat daftar,
          atau Anda tambahkan sendiri.
        </p>
      </div>

      {countryCounts.size > 1 && (
        <div role="group" aria-label="Filter negara" className="flex flex-wrap gap-1.5">
          {[["all", `Semua negara (${customers?.length ?? 0})`] as const, ...[...countryCounts.entries()].map(([k, n]) => [k, `${COUNTRY_LABEL[k] ?? k} (${n})`] as const)].map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={countryFilter === k}
              onClick={() => setCountryFilter(k)}
              className={`h-9 px-3.5 rounded-full text-xs font-semibold border cursor-pointer ${countryFilter === k ? "bg-vowli-ink text-white border-vowli-ink" : "bg-white text-vowli-muted border-vowli-line hover:text-vowli-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {resetResult && (
        <div role="status" className="rounded-card bg-emerald-50 border border-emerald-200 p-4 space-y-2">
          <div className="text-sm font-bold text-emerald-900">Password baru sudah dibuat</div>
          <div className="text-sm font-mono break-all">
            {resetResult.email} / {resetResult.password}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void navigator.clipboard.writeText(resetResult.country === "id"
                ? `Email: ${resetResult.email}\nPassword baru: ${resetResult.password}\nMasuk: ${window.location.origin}/login`
                : resetResult.country === "my"
                  ? `E-mel: ${resetResult.email}\nKata laluan baharu: ${resetResult.password}\nLog masuk: ${window.location.origin}/my/login`
                  : `Email: ${resetResult.email}\nNew password: ${resetResult.password}\nLog in: ${window.location.origin}${COUNTRY_PREFIX[resetResult.country] ?? ""}/login`)}
              className="min-h-9 px-3 rounded-control bg-vowli-ink text-white text-xs font-semibold cursor-pointer"
            >
              Salin untuk dikirim
            </button>
            <button
              type="button"
              onClick={() => setResetResult(null)}
              className="min-h-9 px-3 rounded-control border border-vowli-line bg-white text-xs font-semibold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      <div className="rounded-card bg-white border border-vowli-line p-5 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {chips.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={`min-h-9 px-3 rounded-pill text-xs cursor-pointer ${
                filter === id ? "bg-vowli-ink text-white font-semibold" : "bg-vowli-canvas text-vowli-muted font-medium"
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void load()}
            className="min-h-9 px-3 rounded-pill border border-vowli-line text-xs font-semibold ml-auto cursor-pointer"
          >
            Muat ulang
          </button>
        </div>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, email, atau WhatsApp" className={input} />

        <div className="rounded-control bg-vowli-canvas border border-vowli-line p-3 space-y-2">
          <div className="text-xs font-bold">Ekspor untuk Meta (Custom Audience / Lookalike)</div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={visible.length === 0}
              onClick={() => downloadCsv(`vowli-pelanggan-${new Date().toISOString().slice(0, 10)}.csv`, buildAudienceCsv(visible, false))}
              className="min-h-9 px-3 rounded-control bg-vowli-ink text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              Ekspor yang tampil ({visible.length})
            </button>
            <button
              type="button"
              disabled={counts.active === 0}
              onClick={() =>
                downloadCsv(
                  `vowli-pembeli-lookalike-${new Date().toISOString().slice(0, 10)}.csv`,
                  buildAudienceCsv((customers ?? []).filter((c) => c.paid_total > 0 || c.stage === "active"), true),
                )
              }
              className="min-h-9 px-3 rounded-control bg-vowli-gold text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              Ekspor pembeli + nilai ({(customers ?? []).filter((c) => c.paid_total > 0 || c.stage === "active").length})
            </button>
          </div>
          <p className="text-[11px] text-vowli-muted leading-relaxed">
            Kolom: email, phone (format 62…), fn, ln, country, dan value (total bayar) khusus file pembeli. Unggah di
            Meta Ads Manager &gt; Audiences &gt; Create &gt; Custom Audience &gt; Customer list. Meta mengacak
            (hash) datanya saat unggah. Untuk Lookalike, pakai file pembeli dan minimal sekitar 100 orang.
          </p>
        </div>

        {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
        {customers && visible.length === 0 && !error && (
          <p className="text-sm text-vowli-muted">{customers.length === 0 ? "Belum ada pendaftar." : "Tidak ada yang cocok."}</p>
        )}

        <ul className="divide-y divide-vowli-line">
          {visible.map((c) => (
            <li key={c.id} className="py-3 space-y-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <div className="min-w-0 flex-1 basis-56">
                  <div className="font-semibold text-sm truncate">{c.name || "(tanpa nama)"}</div>
                  <div className="text-xs text-vowli-muted truncate">
                    <span className="inline-flex items-center h-5 px-1.5 mr-1.5 rounded bg-vowli-line/70 text-[10px] font-bold text-vowli-ink">
                      {COUNTRY_ISO[c.country] ?? c.country.toUpperCase()}
                    </span>
                    {c.email ?? "-"}
                  </div>
                  <div className="text-xs text-vowli-muted">
                    {c.phone ? c.phone : "Nomor WA belum ada"} · daftar{" "}
                    {new Date(c.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                    {c.invitations > 0 ? ` · ${c.invitations} undangan` : ""}
                    {c.paid_foreign.length > 0 ? ` · bayar ${c.paid_foreign.join(", ")}` : ""}
                  </div>
                </div>
                <span className={`px-2.5 h-7 inline-flex items-center rounded-pill border text-xs font-semibold ${STAGE_TONE[c.stage]}`}>
                  {STAGE_LABEL[c.stage]}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {c.phone ? (
                    <a
                      href={waLink(c.phone, followUpText(c), c.country)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-9 px-3 inline-flex items-center rounded-control bg-[#25D366] text-white text-xs font-semibold"
                    >
                      Follow up WA
                    </a>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(editing === c.id ? null : c.id);
                      setPhoneDraft(c.phone ?? "");
                    }}
                    className="min-h-9 px-3 rounded-control border border-vowli-line bg-white text-xs font-semibold cursor-pointer"
                  >
                    {c.phone ? "Ubah nomor" : "Tambah nomor"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={async () => {
                      if (!window.confirm(`Buat password baru untuk ${c.email ?? c.name}? Password lama tidak berlaku lagi.`)) return;
                      const r = await patch({ user_id: c.id, action: "reset_password" }, c.id);
                      const mail = c.email ?? r?.email ?? null;
                      if (r?.password && mail) setResetResult({ email: mail, password: r.password, country: c.country });
                      else if (r?.password) setError("Password sudah dibuat tetapi email akun tidak ditemukan. Cek akun ini di Supabase.");
                    }}
                    className="min-h-9 px-3 rounded-control border border-vowli-line bg-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Password baru
                  </button>
                </div>
              </div>
              {editing === c.id && (
                <div className="flex gap-2">
                  <input
                    value={phoneDraft}
                    onChange={(e) => setPhoneDraft(e.target.value)}
                    inputMode="tel"
                    placeholder="08xxxxxxxxxx"
                    className={input}
                  />
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={async () => {
                      const r = await patch({ user_id: c.id, action: "set_phone", phone: phoneDraft }, c.id);
                      if (r) {
                        setEditing(null);
                        void load();
                      }
                    }}
                    className="min-h-11 px-4 rounded-control bg-vowli-ink text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Simpan
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
