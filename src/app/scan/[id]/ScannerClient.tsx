"use client";

import { useState } from "react";

interface ScannerClientProps {
  invitationId: string;
  checkinKey: string;
  coupleTitle: string;
}

interface ScanOutcome {
  kind: "success" | "duplicate" | "error";
  title: string;
  subtitle: string;
}

export function ScannerClient({
  invitationId,
  checkinKey,
  coupleTitle,
}: ScannerClientProps) {
  const [qrInput, setQrInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkedCount, setCheckedCount] = useState(0);
  const [lastResult, setLastResult] = useState<ScanOutcome | null>(null);

  async function submitCheckinPayload(rawCode: string) {
    if (!rawCode.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitation_id: invitationId,
          checkin_key: checkinKey,
          qr_payload: rawCode.trim(),
        }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        checkin?: {
          outcome?: "checked_in" | "already_checked_in";
          guest_name?: string;
          checked_in_at?: string;
        };
        error?: { message?: string };
      };

      if (!res.ok || !json.checkin) {
        setLastResult({
          kind: "error",
          title: "Check-in Ditolak",
          subtitle: json.error?.message ?? "Kode QR tidak terdaftar untuk acara ini.",
        });
        return;
      }

      if (json.checkin.outcome === "already_checked_in") {
        setLastResult({
          kind: "duplicate",
          title: `Sudah Check-in: ${json.checkin.guest_name ?? "Tamu"}`,
          subtitle: `Tercatat masuk sebelumnya pada ${(json.checkin.checked_in_at ?? "").slice(11, 19)} UTC.`,
        });
        return;
      }

      setCheckedCount((c) => c + 1);
      setQrInput("");
      setLastResult({
        kind: "success",
        title: `Selamat Datang, ${json.checkin.guest_name ?? "Tamu Undangan"}!`,
        subtitle: "Kehadiran berhasil dicatat di Buku Tamu resepsionis.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
              Meja Resepsionis QR Check-in
            </div>
            <h1 className="text-lg font-bold text-white mt-0.5">{coupleTitle}</h1>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold tabular-nums">
            Hadir Sesi Ini: {checkedCount}
          </span>
        </div>

        {lastResult && (
          <div
            role="status"
            className={`p-4 rounded-2xl border space-y-1 ${
              lastResult.kind === "success"
                ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-100"
                : lastResult.kind === "duplicate"
                  ? "bg-amber-950/80 border-amber-500/50 text-amber-100"
                  : "bg-rose-950/80 border-rose-500/50 text-rose-100"
            }`}
          >
            <div className="text-sm font-bold">{lastResult.title}</div>
            <div className="text-xs opacity-90">{lastResult.subtitle}</div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitCheckinPayload(qrInput);
          }}
          className="space-y-3"
        >
          <label className="block text-xs font-semibold text-slate-300">
            Pindai Barcode Scanner USB / Kamera atau Tempel Kode Tiket (`VOWLI:...`)
          </label>
          <input
            type="text"
            autoFocus
            value={qrInput}
            onChange={(e) => setQrInput(e.target.value)}
            placeholder="VOWLI:550e8400-e29b-41d4-a716-..."
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-xs font-mono-tabular text-white focus:outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            disabled={busy || !qrInput.trim()}
            className="w-full py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold hover:bg-emerald-300 disabled:opacity-50 cursor-pointer"
          >
            {busy ? "Memverifikasi Tiket..." : "Verifikasi Kehadiran Tamu"}
          </button>
        </form>
      </div>
    </main>
  );
}
