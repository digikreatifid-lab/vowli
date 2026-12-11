"use client";

import { countryFromPhone, COUNTRY_CHIP, type PhoneCountry } from "@/lib/phoneCountry";
import { useCallback, useEffect, useMemo, useState } from "react";

type Stage = "new" | "contacted" | "interested" | "trial" | "waiting_payment" | "won" | "lost";

interface Lead {
  id: string;
  name: string;
  phone: string;
  interest: string;
  wedding_date: string | null;
  message: string | null;
  source: string;
  utm: Record<string, unknown>;
  stage: Stage;
  admin_note: string;
  contact_count: number;
  last_contact_at: string | null;
  created_at: string;
  registered: boolean;
  paid: boolean;
}

const STAGES: ReadonlyArray<{ id: Stage; label: string; tone: string }> = [
  { id: "new", label: "Baru", tone: "bg-sky-50 text-sky-800 border-sky-200" },
  { id: "contacted", label: "Sudah dihubungi", tone: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  { id: "interested", label: "Tertarik", tone: "bg-violet-50 text-violet-800 border-violet-200" },
  { id: "trial", label: "Sedang coba", tone: "bg-amber-50 text-amber-900 border-amber-200" },
  { id: "waiting_payment", label: "Menunggu bayar", tone: "bg-orange-50 text-orange-900 border-orange-200" },
  { id: "won", label: "Jadi pelanggan", tone: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  { id: "lost", label: "Tidak jadi", tone: "bg-slate-100 text-slate-700 border-slate-200" },
];
const STAGE_BY_ID = new Map(STAGES.map((s) => [s.id, s]));
const INTEREST_LABEL: Record<string, string> = { pengantin: "Calon pengantin", wo: "Wedding Organizer", lainnya: "Lainnya" };

function waLink(phone: string, text: string): string {
  return `https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(text)}`;
}

function followUpText(l: Lead): string {
  const first = l.name.trim().split(/\s+/)[0] || "Kak";
  if (l.interest === "wo") {
    return `Halo ${first}, saya dari Vowli. Terima kasih sudah tertarik dengan paket Wedding Organizer kami. Boleh saya jelaskan paket kuota dan cara kerjanya?`;
  }
  switch (l.stage) {
    case "trial":
      return `Halo ${first}, saya dari Vowli. Bagaimana undangannya, ada bagian yang masih bingung? Kalau mau, kirim saja datanya ke sini dan kami bantu isikan.`;
    case "waiting_payment":
      return `Halo ${first}, saya dari Vowli. Undangan Kakak sudah siap diaktifkan. Tinggal selesaikan pembayaran lewat QRIS, setelah itu langsung aktif. Ada yang bisa kami bantu?`;
    default:
      return `Halo ${first}, saya dari Vowli. Terima kasih sudah menghubungi kami soal undangan pernikahan digital. Kapan rencana acaranya? Kami bisa bantu buatkan, tinggal kirim data dan foto.`;
  }
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function LeadsPanel() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Stage | "all">("all");
  const [query, setQuery] = useState("");
  const [cFilter, setCFilter] = useState<PhoneCountry | "all">("all");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", interest: "pengantin", message: "" });
  const [formError, setFormError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/leads", { cache: "no-store" });
      const json = (await res.json().catch(() => ({}))) as { leads?: Lead[]; error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message ?? "Gagal memuat lead.");
      setLeads(json.leads ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat lead.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function patch(id: string, body: Record<string, unknown>) {
    const res = await fetch("/api/admin/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...body }),
    });
    if (res.ok) void load();
    else setError("Gagal menyimpan perubahan.");
  }

  async function addLead() {
    setFormError(null);
    const res = await fetch("/api/admin/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, source: "manual" }),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
    if (!res.ok) {
      setFormError(json.error?.message ?? "Gagal menambah lead.");
      return;
    }
    setForm({ name: "", phone: "", interest: "pengantin", message: "" });
    setAdding(false);
    void load();
  }

  async function remove(l: Lead) {
    if (!window.confirm(`Hapus lead ${l.name}? Tindakan ini tidak bisa dibatalkan.`)) return;
    const res = await fetch(`/api/admin/leads?id=${encodeURIComponent(l.id)}`, { method: "DELETE" });
    if (res.ok) void load();
  }

  const counts = useMemo(() => {
    const m = new Map<Stage, number>();
    for (const l of leads) m.set(l.stage, (m.get(l.stage) ?? 0) + 1);
    return m;
  }, [leads]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((l) => {
      if (filter !== "all" && l.stage !== filter) return false;
      if (cFilter !== "all" && countryFromPhone(l.phone) !== cFilter) return false;
      if (!q) return true;
      return l.name.toLowerCase().includes(q) || l.phone.includes(q.replace(/[^0-9]/g, "") || "\u0000") || (l.message ?? "").toLowerCase().includes(q);
    });
  }, [leads, filter, query, cFilter]);

  const waiting = leads.filter((l) => l.stage === "new").length;
  const won = counts.get("won") ?? 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Leads (calon pelanggan)</h2>
          <p className="text-xs text-slate-500 max-w-xl">
            Semua orang yang mengisi form sebelum chat WhatsApp masuk ke sini, walau akhirnya tidak chat. Geser tahapnya
            sesuai perkembangan dan follow up lewat WA.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} className="min-h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold cursor-pointer">
            Muat ulang
          </button>
          <button type="button" onClick={() => setAdding((v) => !v)} className="min-h-10 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer">
            + Tambah lead
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-white border border-slate-200">
          <div className="text-[11px] text-slate-500">Total lead</div>
          <div className="text-xl font-bold">{leads.length}</div>
        </div>
        <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
          <div className="text-[11px] text-sky-800">Belum dihubungi</div>
          <div className="text-xl font-bold text-sky-900">{waiting}</div>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
          <div className="text-[11px] text-emerald-800">Jadi pelanggan</div>
          <div className="text-xl font-bold text-emerald-900">{won}</div>
        </div>
        <div className="p-3 rounded-xl bg-white border border-slate-200">
          <div className="text-[11px] text-slate-500">Konversi</div>
          <div className="text-xl font-bold">{leads.length ? Math.round((won / leads.length) * 100) : 0}%</div>
        </div>
      </div>

      {adding && (
        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
          <div className="grid sm:grid-cols-2 gap-2.5">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="No. WhatsApp, 08..." inputMode="tel" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
            <select value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
              <option value="pengantin">Calon pengantin</option>
              <option value="wo">Wedding Organizer</option>
              <option value="lainnya">Lainnya</option>
            </select>
            <input value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Catatan awal (opsional)" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
          </div>
          {formError && <p className="text-xs text-rose-700">{formError}</p>}
          <button type="button" onClick={() => void addLead()} className="min-h-10 px-4 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer">
            Simpan lead
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setFilter("all")} className={`px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${filter === "all" ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-200"}`}>
          Semua ({leads.length})
        </button>
        {STAGES.map((s) => (
          <button key={s.id} type="button" onClick={() => setFilter(s.id)} className={`px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${filter === s.id ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-200"}`}>
            {s.label} ({counts.get(s.id) ?? 0})
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5 items-center">
        <span className="text-[11px] text-slate-500">Negara:</span>
        {(["all", "id", "my", "sg"] as const).map((c) => (
          <button key={c} type="button" onClick={() => setCFilter(c)} className={`px-3 py-1 rounded-full border text-xs font-semibold cursor-pointer ${cFilter === c ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-200"}`}>
            {c === "all" ? "Semua" : COUNTRY_CHIP[c]}
          </button>
        ))}
      </div>

      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, nomor, atau pesan" className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm" />

      {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
      {loading && <p className="text-xs text-slate-500">Memuat...</p>}
      {!loading && shown.length === 0 && (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
          Belum ada lead di tahap ini. Lead muncul otomatis saat pengunjung mengisi form di tombol &quot;Tanya via WA&quot;.
        </div>
      )}

      <div className="space-y-2.5">
        {shown.map((l) => {
          const st = STAGE_BY_ID.get(l.stage)!;
          const utm = l.utm as Record<string, unknown>;
          const campaign = typeof utm.campaign === "string" ? utm.campaign : null;
          const noteValue = notes[l.id] ?? l.admin_note;
          return (
            <article key={l.id} className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-slate-900">{l.name}</div>
                  <div className="text-xs text-slate-600">
                    {l.phone} · {COUNTRY_CHIP[countryFromPhone(l.phone)]} · {INTEREST_LABEL[l.interest] ?? l.interest}
                    {l.wedding_date ? ` · acara ${l.wedding_date}` : ""}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Masuk {fmtDate(l.created_at)} · dihubungi {l.contact_count}x{campaign ? ` · iklan: ${campaign}` : ""}
                    {utm.fbclid ? " · dari Meta Ads" : ""}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${st.tone}`}>{st.label}</span>
                  {l.registered && <span className="px-2 py-0.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 text-[11px] font-semibold">Sudah daftar akun</span>}
                  {l.paid && <span className="px-2 py-0.5 rounded-full border border-emerald-300 bg-emerald-100 text-emerald-900 text-[11px] font-semibold">Sudah bayar</span>}
                </div>
              </div>
              {l.message && <p className="text-xs text-slate-700 bg-slate-50 rounded-lg px-3 py-2">&ldquo;{l.message}&rdquo;</p>}
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={waLink(l.phone, followUpText(l))}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void patch(l.id, { mark_contacted: true })}
                  className="min-h-10 px-3.5 inline-flex items-center rounded-xl bg-[#25D366] text-white text-xs font-bold"
                >
                  Chat WA
                </a>
                <select value={l.stage} onChange={(e) => void patch(l.id, { stage: e.target.value })} className="min-h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-xs">
                  {STAGES.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
                <button type="button" onClick={() => void remove(l)} className="min-h-10 px-3 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold cursor-pointer">
                  Hapus
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  value={noteValue}
                  onChange={(e) => setNotes((p) => ({ ...p, [l.id]: e.target.value }))}
                  placeholder="Catatan (mis. minta tema adat, janji kirim data Senin)"
                  maxLength={2000}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={noteValue === l.admin_note}
                  onClick={() => void patch(l.id, { admin_note: noteValue })}
                  className="px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
