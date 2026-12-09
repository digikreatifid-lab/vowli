"use client";

import { countryFromPhone, COUNTRY_CHIP, type PhoneCountry } from "@/lib/phoneCountry";
import { useCallback, useEffect, useMemo, useState } from "react";
import { compressImageToWebP } from "@/lib/media/compress";

type PhotoSlot = "cover" | "bride" | "groom" | "quote" | "love_story" | "closing";

const SLOTS: ReadonlyArray<{ id: PhotoSlot; label: string }> = [
  { id: "cover", label: "Sampul" },
  { id: "bride", label: "Mempelai wanita" },
  { id: "groom", label: "Mempelai pria" },
  { id: "quote", label: "Kutipan" },
  { id: "love_story", label: "Kisah cinta" },
  { id: "closing", label: "Penutup" },
];

type PayState = "paid" | "pending" | "unpaid" | "expired";

interface QuickOrder {
  id: string;
  slug: string;
  title: string;
  theme_id: string;
  tier: string;
  expires_at: string | null;
  created_at: string;
  customer_email: string | null;
  customer_name: string | null;
  customer_wa: string | null;
  payState: PayState;
  country?: "id" | "my" | "uk" | "us" | "ae" | "sg";
  paidAmount: number | null;
  paidAt: string | null;
}

const CARD_COUNTRIES = [
  { id: "my", label: "Malaysia (RM)" },
  { id: "sg", label: "Singapura (S$)" },
] as const;

/** Tautan bayar kartu (Stripe) untuk pelanggan luar negeri; dikirim lewat WhatsApp. */
function CardLinkBox({ order }: { order: QuickOrder }) {
  const initialCountry = order.country && order.country !== "id" ? order.country : "my";
  const [country, setCountry] = useState<"my" | "uk" | "us" | "ae" | "sg">(initialCountry);
  const [item, setItem] = useState<"lite" | "pro">(order.tier === "lite" ? "lite" : "pro");
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<{ url: string; display: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const sel = "h-9 rounded-control border border-vowli-line bg-white px-2 text-xs";

  async function make() {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/stripe-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitation_id: order.id, item_type: item, country }),
      });
      const j = (await res.json().catch(() => ({}))) as { url?: string; display?: string; error?: { message?: string } };
      if (!res.ok || !j.url) setErr(j.error?.message ?? "Gagal membuat tautan.");
      else setLink({ url: j.url, display: j.display ?? "" });
    } finally {
      setBusy(false);
    }
  }

  const msg = link
    ? `Hello ${order.customer_name || ""}, your Vowli invitation ${order.title} is ready. Please pay ${link.display} securely by card here (valid 23 hours): ${link.url}\nYour invitation will be activated automatically after payment. Thank you!`
    : "";

  return (
    <div className="basis-full mt-1 rounded-control bg-vowli-canvas border border-vowli-line p-2.5 flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold">Tautan bayar kartu</span>
      <select className={sel} value={country} onChange={(e) => setCountry(e.target.value as typeof country)}>
        {CARD_COUNTRIES.map((c) => (<option key={c.id} value={c.id}>{c.label}</option>))}
      </select>
      <select className={sel} value={item} onChange={(e) => setItem(e.target.value as "lite" | "pro")}>
        <option value="lite">Lite</option>
        <option value="pro">Pro</option>
      </select>
      <button type="button" disabled={busy} onClick={() => void make()} className="min-h-9 px-3 rounded-control bg-vowli-ink text-white text-xs font-semibold disabled:opacity-50 cursor-pointer">
        {busy ? "Membuat..." : link ? "Buat ulang" : "Buat tautan"}
      </button>
      {link && (
        <>
          <button type="button" onClick={() => void navigator.clipboard?.writeText(link.url)} className="min-h-9 px-3 rounded-control border border-vowli-line text-xs font-semibold cursor-pointer">Salin</button>
          {order.customer_wa && (
            <a href={waLink(order.customer_wa, msg)} target="_blank" rel="noopener noreferrer" className="min-h-9 px-3 inline-flex items-center rounded-control bg-[#25D366] text-white text-xs font-semibold">Kirim via WA ({link.display})</a>
          )}
        </>
      )}
      {err && <span className="text-xs text-vowli-err">{err}</span>}
    </div>
  );
}

const PAY_LABEL: Record<PayState, string> = {
  paid: "Sudah bayar",
  pending: "Menunggu konfirmasi",
  unpaid: "Belum bayar",
  expired: "Kedaluwarsa",
};

const PAY_TONE: Record<PayState, string> = {
  paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
  pending: "bg-amber-50 text-amber-900 border-amber-200",
  unpaid: "bg-rose-50 text-rose-800 border-rose-200",
  expired: "bg-slate-100 text-slate-700 border-slate-200",
};

function waLink(raw: string, text: string): string {
  let n = raw.replace(/[^0-9]/g, "");
  if (n.startsWith("0")) n = `62${n.slice(1)}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

interface CreatedResult {
  invitationId: string;
  slug: string;
  previewToken: string | null;
  email: string;
  password: string | null;
  accountCreated: boolean;
  warnings: string[];
}

async function uploadOne(file: File, invitationId: string, slot: PhotoSlot | "gallery"): Promise<string> {
  const compressed = await compressImageToWebP(file);
  const pres = await fetch("/api/admin/pesanan-cepat/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      invitation_id: invitationId,
      slot,
      content_type: compressed.contentType,
      byte_size: compressed.byteSize,
    }),
  });
  const pj = (await pres.json().catch(() => ({}))) as {
    uploadUrl?: string;
    publicUrl?: string;
    requiredHeaders?: Record<string, string>;
    error?: { message?: string };
  };
  if (!pres.ok || !pj.uploadUrl || !pj.publicUrl) {
    throw new Error(pj.error?.message ?? "Gagal meminta izin unggah.");
  }
  const put = await fetch(pj.uploadUrl, {
    method: "PUT",
    headers: pj.requiredHeaders ?? { "Content-Type": compressed.contentType },
    body: compressed.blob,
  });
  if (!put.ok) throw new Error("Unggah ke penyimpanan gagal (cek CORS R2).");
  return pj.publicUrl;
}

export function PesananCepatPanel() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [wa, setWa] = useState("");
  const [password, setPassword] = useState("");
  const [tier, setTier] = useState<"lite" | "pro" | "gold">("pro");
  const [json, setJson] = useState("");
  const [files, setFiles] = useState<Partial<Record<PhotoSlot, File>>>({});
  const [gallery, setGallery] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreatedResult | null>(null);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);

  const [orders, setOrders] = useState<QuickOrder[] | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | PayState>("all");
  const [query, setQuery] = useState("");
  const [cFilter, setCFilter] = useState<PhoneCountry | "all">("all");

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/pesanan-cepat", { cache: "no-store" });
      const json = (await res.json().catch(() => ({}))) as { orders?: QuickOrder[]; error?: { message?: string } };
      if (!res.ok || !json.orders) {
        setOrdersError(json.error?.message ?? "Daftar pesanan belum bisa dimuat.");
        return;
      }
      setOrdersError(null);
      setOrders(json.orders);
    } catch {
      setOrdersError("Daftar pesanan belum bisa dimuat.");
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const counts = useMemo(() => {
    const c: Record<PayState, number> = { paid: 0, pending: 0, unpaid: 0, expired: 0 };
    for (const o of orders ?? []) c[o.payState] += 1;
    return c;
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (orders ?? []).filter((o) => {
      if (filter !== "all" && o.payState !== filter) return false;
      if (cFilter !== "all" && (o.country ?? countryFromPhone(o.customer_wa)) !== cFilter) return false;
      if (!q) return true;
      return [o.title, o.customer_email, o.customer_name, o.customer_wa, o.slug]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [orders, filter, query, cFilter]);

  const ready = email.trim() !== "" && json.trim() !== "" && !busy;

  async function handleCreate() {
    setError(null);
    setResult(null);
    setUploadErrors([]);
    let content: unknown;
    try {
      content = JSON.parse(json);
    } catch {
      setError("Blok data bukan JSON yang valid. Tempel persis dari hasil yang saya kirim.");
      return;
    }
    setBusy(true);
    try {
      setProgress("Membuat akun dan undangan…");
      const res = await fetch("/api/admin/pesanan-cepat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim(),
          wa: wa.trim(),
          password: password.trim() || undefined,
          tier,
          content,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<CreatedResult> & {
        error?: { message?: string };
      };
      if (!res.ok || !data.invitationId) {
        setError(data.error?.message ?? "Gagal membuat pesanan.");
        return;
      }
      const created = data as CreatedResult;
      setResult(created);

      const photoUrls: Partial<Record<PhotoSlot, string>> = {};
      const errs: string[] = [];
      for (const slot of SLOTS) {
        const f = files[slot.id];
        if (!f) continue;
        setProgress(`Mengunggah foto ${slot.label.toLowerCase()}…`);
        try {
          photoUrls[slot.id] = await uploadOne(f, created.invitationId, slot.id);
        } catch (e) {
          errs.push(`${slot.label}: ${e instanceof Error ? e.message : "gagal"}`);
        }
      }
      const galleryUrls: string[] = [];
      for (let i = 0; i < Math.min(gallery.length, 15); i += 1) {
        setProgress(`Mengunggah galeri ${i + 1}/${Math.min(gallery.length, 15)}…`);
        try {
          galleryUrls.push(await uploadOne(gallery[i]!, created.invitationId, "gallery"));
        } catch (e) {
          errs.push(`Galeri ${i + 1}: ${e instanceof Error ? e.message : "gagal"}`);
        }
      }
      if (Object.keys(photoUrls).length > 0 || galleryUrls.length > 0) {
        setProgress("Memasang foto ke undangan…");
        const patch = await fetch("/api/admin/pesanan-cepat", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invitation_id: created.invitationId,
            ...photoUrls,
            gallery: galleryUrls.length > 0 ? galleryUrls : undefined,
          }),
        });
        if (!patch.ok) {
          const pj = (await patch.json().catch(() => ({}))) as { error?: { message?: string } };
          errs.push(`Memasang foto: ${pj.error?.message ?? "gagal"}`);
        }
      }
      setUploadErrors(errs);
      void loadOrders();
    } catch {
      setError("Terjadi kendala jaringan. Cek dashboard sebelum mencoba lagi agar tidak ganda.");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "https://vowli.art";
  const message = result
    ? [
        "Halo! Undangan digital Anda sudah siap.",
        "",
        `Masuk: ${origin}/login`,
        `Email: ${result.email}`,
        result.password ? `Password: ${result.password}` : "Password: (memakai password akun Anda yang lama)",
        "",
        `Alamat undangan: ${origin}/${result.slug}`,
        "Silakan cek, ubah bila perlu, lalu lanjutkan pembayaran untuk mengaktifkan dan menyebarkannya.",
      ].join("\n")
    : "";

  const input =
    "w-full min-h-11 rounded-control border border-vowli-line bg-white px-3 py-2 text-sm focus:outline-none focus:border-vowli-royal";

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Pesanan Cepat</h2>
        <p className="text-sm text-vowli-muted mt-1">
          Buat akun customer dan undangan terisi sekaligus. Tempel blok data dari Claude, pilih foto, lalu tekan Buat.
        </p>
      </div>

      <div className="rounded-card bg-white border border-vowli-line p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-xs font-semibold">
            Email customer*
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${input} mt-1`} />
          </label>
          <label className="text-xs font-semibold">
            Nama customer
            <input value={name} onChange={(e) => setName(e.target.value)} className={`${input} mt-1`} />
          </label>
          <label className="text-xs font-semibold">
            No. WhatsApp customer
            <input value={wa} onChange={(e) => setWa(e.target.value)} inputMode="tel" className={`${input} mt-1`} />
          </label>
          <label className="text-xs font-semibold">
            Password (kosongkan agar dibuat otomatis)
            <input value={password} onChange={(e) => setPassword(e.target.value)} className={`${input} mt-1`} />
          </label>
          <label className="text-xs font-semibold">
            Paket
            <select value={tier} onChange={(e) => setTier(e.target.value as "lite" | "pro" | "gold")} className={`${input} mt-1`}>
              <option value="lite">Lite</option>
              <option value="pro">Pro</option>
              <option value="gold">Gold</option>
            </select>
          </label>
        </div>

        <label className="block text-xs font-semibold">
          Blok data undangan (JSON dari Claude)*
          <textarea
            value={json}
            onChange={(e) => setJson(e.target.value)}
            rows={9}
            spellCheck={false}
            className={`${input} mt-1 font-mono text-xs`}
            placeholder='{"theme_id": "...", "couple": {...}, "events": [...]}'
          />
        </label>

        <div>
          <div className="text-xs font-semibold mb-2">Foto (opsional, otomatis dikompres)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SLOTS.map((s) => (
              <label key={s.id} className="flex items-center gap-2 text-xs">
                <span className="w-32 shrink-0 font-medium">{s.label}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setFiles((prev) => ({ ...prev, [s.id]: f }));
                  }}
                  className="min-w-0 flex-1 text-xs"
                />
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs mt-2">
            <span className="w-32 shrink-0 font-medium">Galeri (maks 15)</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setGallery(Array.from(e.target.files ?? []).slice(0, 15))}
              className="min-w-0 flex-1 text-xs"
            />
          </label>
          {gallery.length > 0 && <p className="text-xs text-vowli-muted mt-1">{gallery.length} foto dipilih</p>}
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-control bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={!ready}
          onClick={() => void handleCreate()}
          className="w-full sm:w-auto min-h-11 px-6 rounded-control bg-vowli-ink text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
        >
          {busy ? progress || "Memproses…" : "Buat akun & undangan"}
        </button>
      </div>

      {result && (
        <div className="rounded-card bg-emerald-50 border border-emerald-200 p-5 space-y-3">
          <div className="text-sm font-bold text-emerald-900">
            {result.accountCreated ? "Akun dan undangan berhasil dibuat" : "Undangan dibuat di akun yang sudah ada"}
          </div>
          <dl className="text-sm grid grid-cols-[110px_1fr] gap-y-1">
            <dt className="text-vowli-muted">Email</dt>
            <dd className="font-mono break-all">{result.email}</dd>
            <dt className="text-vowli-muted">Password</dt>
            <dd className="font-mono">{result.password ?? "tidak diubah"}</dd>
            <dt className="text-vowli-muted">Undangan</dt>
            <dd className="font-mono break-all">
              {origin}/{result.slug}
            </dd>
          </dl>
          {result.warnings.length > 0 && (
            <ul className="text-xs text-amber-900 list-disc pl-5">
              {result.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          {uploadErrors.length > 0 && (
            <ul className="text-xs text-rose-800 list-disc pl-5">
              {uploadErrors.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          <textarea readOnly value={message} rows={8} className={`${input} font-mono text-xs`} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void navigator.clipboard.writeText(message)}
              className="min-h-11 px-4 rounded-control bg-vowli-ink text-white text-xs font-semibold cursor-pointer"
            >
              Salin pesan untuk customer
            </button>
            {result.previewToken && (
              <a
                href={`/preview/${encodeURIComponent(result.slug)}?token=${encodeURIComponent(result.previewToken)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-11 px-4 inline-flex items-center rounded-control border border-vowli-line bg-white text-xs font-semibold"
              >
                Lihat pratinjau
              </a>
            )}
          </div>
        </div>
      )}

      <div className="rounded-card bg-white border border-vowli-line p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold">Pesanan yang sudah dibuat</h3>
          <button
            type="button"
            onClick={() => void loadOrders()}
            className="min-h-9 px-3 rounded-control border border-vowli-line text-xs font-semibold cursor-pointer"
          >
            Muat ulang
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", `Semua (${orders?.length ?? 0})`],
              ["unpaid", `Belum bayar (${counts.unpaid})`],
              ["pending", `Menunggu konfirmasi (${counts.pending})`],
              ["paid", `Sudah bayar (${counts.paid})`],
              ["expired", `Kedaluwarsa (${counts.expired})`],
            ] as const
          ).map(([id, label]) => (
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
        </div>
        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] text-vowli-muted">Negara:</span>
          {(["all", "id", "my", "sg"] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cFilter === c}
              onClick={() => setCFilter(c)}
              className={`min-h-9 px-3 rounded-pill text-xs cursor-pointer ${
                cFilter === c ? "bg-vowli-ink text-white font-semibold" : "bg-vowli-canvas text-vowli-muted font-medium"
              }`}
            >
              {c === "all" ? "Semua" : COUNTRY_CHIP[c]}
            </button>
          ))}
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama, email, atau WhatsApp"
          className={input}
        />

        {ordersError && <p className="text-xs text-vowli-muted">{ordersError}</p>}
        {orders && visibleOrders.length === 0 && !ordersError && (
          <p className="text-sm text-vowli-muted">
            {orders.length === 0 ? "Belum ada pesanan. Pesanan yang Anda buat di atas akan muncul di sini." : "Tidak ada pesanan yang cocok."}
          </p>
        )}

        <ul className="divide-y divide-vowli-line">
          {visibleOrders.map((o) => {
            const reminder = [
              `Halo ${o.customer_name || "Kak"}, undangan digital ${o.title} sudah kami siapkan.`,
              `Silakan cek di ${typeof window !== "undefined" ? window.location.origin : "https://vowli.art"}/login lalu lanjutkan pembayaran agar undangan bisa disebar.`,
              "Jika ada yang ingin diubah, kabari kami ya.",
            ].join("\n");
            return (
              <li key={o.id} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <div className="min-w-0 flex-1 basis-56">
                  <div className="font-semibold text-sm truncate">{o.title}</div>
                  <div className="text-xs text-vowli-muted truncate">
                    {o.customer_name ? `${o.customer_name} · ` : ""}
                    {o.customer_email ?? "-"}
                  </div>
                  <div className="text-xs text-vowli-muted">
                    {o.tier.toUpperCase()} · {o.theme_id} · dibuat{" "}
                    {new Date(o.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                </div>
                <span className={`px-2.5 h-7 inline-flex items-center rounded-pill border text-xs font-semibold ${PAY_TONE[o.payState]}`}>
                  {PAY_LABEL[o.payState]}
                  {o.payState === "paid" && o.paidAmount ? ` · Rp${o.paidAmount.toLocaleString("id-ID")}` : ""}
                </span>
                <div className="flex gap-1.5">
                  {o.customer_wa && (
                    <a
                      href={waLink(o.customer_wa, o.payState === "paid" ? `Halo ${o.customer_name || "Kak"}, terima kasih, undangan ${o.title} sudah aktif.` : reminder)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-9 px-3 inline-flex items-center rounded-control bg-[#25D366] text-white text-xs font-semibold"
                    >
                      {o.payState === "paid" ? "WA" : "Ingatkan WA"}
                    </a>
                  )}
                  {o.payState === "paid" && (
                    <a
                      href={`/${encodeURIComponent(o.slug)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-9 px-3 inline-flex items-center rounded-control border border-vowli-line text-xs font-semibold"
                    >
                      Lihat live
                    </a>
                  )}
                </div>
                {o.payState !== "paid" && <CardLinkBox order={o} />}
              </li>
            );
          })}
        </ul>
        {counts.pending > 0 && (
          <p className="text-xs text-vowli-muted">
            Untuk yang berstatus &quot;Menunggu konfirmasi&quot;, periksa mutasi lalu tekan Tandai Lunas di tab Transaksi.
          </p>
        )}
      </div>
    </section>
  );
}
