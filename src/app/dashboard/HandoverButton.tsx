"use client";

import { useState } from "react";

interface HandoverResult {
  slug: string;
  email: string;
  password: string | null;
  accountCreated: boolean;
}

/** WO menyerahkan undangan klien ke akun klien sendiri. */
export function HandoverButton({
  invitationId,
  title,
  onDone,
}: {
  invitationId: string;
  title: string;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HandoverResult | null>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "https://vowli.art";
  const message = result
    ? [
        `Halo! Undangan digital ${title} sudah siap diserahkan ke Anda.`,
        "",
        `Masuk: ${origin}/login`,
        `Email: ${result.email}`,
        result.password
          ? `Password: ${result.password}`
          : `Password: gunakan password akun Vowli Anda. Jika lupa, atur ulang di ${origin}/lupa-password`,
        ...(result.password ? ["(Disarankan mengganti password setelah masuk.)"] : []),
        "",
        `Alamat undangan: ${origin}/${result.slug}`,
        "Anda bisa mengedit, menyebar lewat WhatsApp, dan memantau RSVP langsung dari dashboard.",
        "Jika Anda kesulitan, kami siap membantu mengeditkan undangan Anda.",
      ].join("\n")
    : "";

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/invitations/${encodeURIComponent(invitationId)}/handover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), name: name.trim() }),
      });
      const json = (await res.json().catch(() => ({}))) as Partial<HandoverResult> & {
        error?: { message?: string };
      };
      if (!res.ok || !json.slug) {
        setError(json.error?.message ?? "Gagal menyerahkan undangan.");
        return;
      }
      setResult(json as HandoverResult);
    } catch {
      setError("Terjadi kendala jaringan. Periksa dashboard sebelum mencoba lagi.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-9 text-sm font-semibold text-vowli-royal hover:underline cursor-pointer"
      >
        Serahkan ke Klien
      </button>
    );
  }

  const input =
    "w-full min-h-11 rounded-control border border-vowli-line bg-white px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal";

  return (
    <div className="w-full rounded-control border border-vowli-line bg-vowli-canvas p-3 space-y-2.5">
      {result ? (
        <>
          <p className="text-sm font-semibold text-emerald-800">Undangan sudah diserahkan ke klien.</p>
          <p className="text-xs text-vowli-muted">
            Undangan ini pindah ke akun klien. Anda tetap bisa memantau dan membantu mengeditnya lewat tombol
            &quot;Bantu edit&quot; di bagian &quot;Diserahkan ke klien&quot;.
          </p>
          <p className="text-xs text-vowli-muted">
            {result.password
              ? "Akun klien baru dibuat otomatis dengan password acak. Password hanya tampil sekali ini, jadi salin pesannya sekarang."
              : "Email ini sudah punya akun Vowli, jadi password lama tetap dipakai dan tidak bisa ditampilkan. Klien bisa mengatur ulang lewat tautan Lupa password di pesan."}
          </p>
          <textarea readOnly value={message} rows={9} className={`${input} font-mono text-xs`} />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void navigator.clipboard.writeText(message)}
              className="min-h-11 px-4 rounded-control bg-vowli-ink text-white text-xs font-semibold cursor-pointer"
            >
              Salin pesan untuk klien
            </button>
            <button
              type="button"
              onClick={onDone}
              className="min-h-11 px-4 rounded-control border border-vowli-line bg-white text-xs font-semibold cursor-pointer"
            >
              Selesai
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-xs text-vowli-muted">
            Klien akan mendapat akun sendiri. Setelah diserahkan, klien yang mengelola undangannya dan Anda tetap bisa membantu mengedit.
          </p>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email klien"
            className={input}
          />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama klien (opsional)" className={input} />
          {error && (
            <p role="alert" className="text-xs text-rose-700">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || !email.trim()}
              onClick={() => void submit()}
              className="min-h-11 px-4 rounded-control bg-vowli-ink text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {busy ? "Memproses…" : "Serahkan sekarang"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-h-11 px-4 rounded-control border border-vowli-line bg-white text-xs font-semibold cursor-pointer"
            >
              Batal
            </button>
          </div>
        </>
      )}
    </div>
  );
}
