"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { trackPixel } from "@/lib/analytics/metaPixel";
import { normalizeIndonesianPhone } from "@/lib/format";
import { getAdminWhatsappNumber } from "@/lib/payments/mode";
import { readStoredVoucher } from "@/lib/promo/storedVoucher";

/**
 * Tombol mengambang "Tanya via WA". Pengunjung mengisi form singkat dulu (nama + nomor WA),
 * datanya tersimpan di mini CRM admin (tab Leads), lalu WhatsApp terbuka.
 */
export function AskWhatsappButton() {
  const number = getAdminWhatsappNumber();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [interest, setInterest] = useState<"pengantin" | "wo" | "lainnya">("pengantin");
  const [weddingDate, setWeddingDate] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!number) return null;

  function readUtm() {
    const q = new URLSearchParams(window.location.search);
    const pick = (k: string) => q.get(k)?.slice(0, 80) || undefined;
    return {
      source: pick("utm_source"),
      medium: pick("utm_medium"),
      campaign: pick("utm_campaign"),
      content: pick("utm_content"),
      fbclid: q.has("fbclid") || undefined,
      voucher: readStoredVoucher() ?? undefined,
    };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Nama wajib diisi.");
      return;
    }
    if (!normalizeIndonesianPhone(phone)) {
      setError("Nomor WhatsApp belum benar, contoh: 081234567890.");
      return;
    }
    setBusy(true);
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 5000);
      try {
        const res = await fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            phone: phone.trim(),
            interest,
            wedding_date: weddingDate.trim() || undefined,
            message: message.trim() || undefined,
            website,
            utm: readUtm(),
          }),
          signal: ctrl.signal,
        });
        if (res.status === 400) {
          const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
          setError(json.error?.message ?? "Periksa kembali data Anda.");
          return;
        }
      } catch {
        // Penyimpanan gagal/lambat: tetap lanjutkan ke WhatsApp agar calon pelanggan tidak hilang.
      } finally {
        window.clearTimeout(timer);
      }
      trackPixel("Lead", { content_name: "landing_whatsapp_form" });
      const lines = [
        `Halo Admin Vowli, saya ${name.trim()}.`,
        interest === "wo"
          ? "Saya Wedding Organizer dan tertarik dengan paket kuota."
          : "Saya tertarik membuat undangan pernikahan digital.",
        weddingDate.trim() ? `Rencana acara: ${weddingDate.trim()}.` : "",
        message.trim() ? `Pertanyaan: ${message.trim()}` : "Boleh tanya-tanya dulu?",
      ].filter(Boolean);
      window.location.assign(`https://wa.me/${number}?text=${encodeURIComponent(lines.join(" "))}`);
    } finally {
      setBusy(false);
    }
  }

  const field =
    "w-full min-h-11 rounded-xl border border-vowli-line bg-white px-3.5 text-sm focus:outline-none focus:border-vowli-ink";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          trackPixel("Contact", { content_name: "landing_whatsapp" });
        }}
        className="vk-wa fixed right-4 bottom-5 z-40 inline-flex items-center justify-center gap-2 w-12 h-12 sm:w-auto sm:pl-3.5 sm:pr-4 rounded-full bg-[#25D366] text-white text-sm font-bold shadow-lg shadow-black/20 hover:brightness-95 cursor-pointer"
        aria-label="Tanya admin Vowli lewat WhatsApp"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="w-5 h-5 fill-current">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm5.8 14.13c-.24.68-1.42 1.3-1.95 1.35-.5.05-.97.23-3.28-.68-2.78-1.1-4.55-3.95-4.69-4.13-.14-.18-1.12-1.49-1.12-2.85 0-1.35.71-2.02.96-2.29.25-.27.55-.34.73-.34h.52c.17 0 .4-.06.62.48.24.56.8 1.94.87 2.08.07.14.12.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.36-.41.48-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.9 1.05.93 1.93 1.22 2.2 1.36.27.14.43.12.59-.07.16-.18.68-.79.86-1.07.18-.27.36-.23.61-.14.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.17 1.34Z" />
        </svg>
        <span className="hidden sm:inline">Tanya via WA</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ask-wa-title"
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
        >
          <form
            onSubmit={submit}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 space-y-3.5 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="ask-wa-title" className="text-lg font-bold text-vowli-ink">
                  Tanya admin Vowli
                </h2>
                <p className="text-xs text-vowli-muted leading-relaxed">
                  Isi singkat dulu supaya kami bisa membantu lebih cepat. Setelah itu WhatsApp langsung terbuka.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup"
                className="w-10 h-10 grid place-items-center rounded-full hover:bg-vowli-canvas cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block text-xs font-semibold text-vowli-ink">
              Nama
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Nama Anda" className={`${field} mt-1`} />
            </label>
            <label className="block text-xs font-semibold text-vowli-ink">
              No. WhatsApp
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" className={`${field} mt-1`} />
            </label>
            <label className="block text-xs font-semibold text-vowli-ink">
              Saya
              <select value={interest} onChange={(e) => setInterest(e.target.value as typeof interest)} className={`${field} mt-1`}>
                <option value="pengantin">Calon pengantin</option>
                <option value="wo">Wedding Organizer</option>
                <option value="lainnya">Lainnya</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-vowli-ink">
              Rencana tanggal acara <span className="font-normal text-vowli-muted">(opsional)</span>
              <input value={weddingDate} onChange={(e) => setWeddingDate(e.target.value)} placeholder="Contoh: Maret 2027" maxLength={40} className={`${field} mt-1`} />
            </label>
            <label className="block text-xs font-semibold text-vowli-ink">
              Yang ingin ditanyakan <span className="font-normal text-vowli-muted">(opsional)</span>
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={2} maxLength={500} placeholder="Contoh: bisa dibuatkan? berapa lama jadinya?" className={`${field} mt-1 py-2.5`} />
            </label>
            {/* Jebakan bot: tersembunyi dari manusia. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Website
                <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </label>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-700">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className="w-full min-h-12 rounded-xl bg-[#25D366] text-white text-sm font-bold disabled:opacity-60 cursor-pointer">
              {busy ? "Membuka WhatsApp..." : "Lanjut ke WhatsApp"}
            </button>
            <p className="text-[11px] text-vowli-muted text-center">
              Nomor Anda hanya dipakai admin Vowli untuk membalas pertanyaan ini.
            </p>
          </form>
        </div>
      )}
    </>
  );
}
