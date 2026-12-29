"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { LandingTheme } from "@/components/landing/home/landingThemes";
import { WA_PRESET_LABELS, WA_PRESETS } from "@/lib/constants";
import { buildWhatsAppBroadcastMessage } from "@/lib/format";
import type { WaPresetId } from "@/types/invitation";

const STYLES: ReadonlyArray<WaPresetId> = ["formal", "islami", "kristiani", "santai"];
const SAMPLE = "Keluarga Besar Hendra\nRani dan Bagas\nPak RT 05";

/** Tautan dalam bentuk yang enak dibaca; teks aneh yang diketik tamu dibiarkan apa adanya. */
function readableLink(url: string): string {
  try {
    return decodeURIComponent(url.replace(/\+/g, " ")).replace("https://", "");
  } catch {
    return url;
  }
}

/** *tebal* ala WhatsApp menjadi <strong>, tautan disorot. */
function chatText(message: string): ReactNode[] {
  return message.split(/(\*[^*\n]+\*|https?:\/\/\S+)/g).map((part, i) => {
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <strong key={i}>{part.slice(1, -1)}</strong>;
    if (/^https?:/.test(part)) return <span key={i} className="vh-chat-link">{readableLink(part)}</span>;
    return part;
  });
}

/** Coba daftar tamu: tiap baris nama menjadi satu pesan WhatsApp dengan tautannya sendiri. */
export function GuestMessages({
  theme,
  couple,
  slug,
  date,
  onOpenFor,
}: {
  theme: LandingTheme;
  couple: string;
  slug: string;
  date: string;
  onOpenFor: (guest: string) => void;
}) {
  const [text, setText] = useState(SAMPLE);
  const [style, setStyle] = useState<WaPresetId>("formal");
  const [index, setIndex] = useState(0);

  const guests = useMemo(
    () => text.split("\n").map((n) => n.replace(/[*{}<>]/g, "").trim().slice(0, 60)).filter(Boolean).slice(0, 200),
    [text],
  );
  const current = guests[Math.min(index, guests.length - 1)] ?? "Tamu Undangan";
  const message = buildWhatsAppBroadcastMessage({
    templateBody: WA_PRESETS[style],
    guestName: current,
    coupleTitle: couple,
    heroDateIso: date,
    baseUrl: "https://vowli.art",
    slug,
  });

  return (
    <section id="sebar" className="vh-send">
      <div className="vh-section vh-send-grid">
        <div>
          <h2 className="vh-h2">Tiap tamu menerima undangan dengan namanya sendiri</h2>
          <p className="vh-lead">
            Tulis nama tamu, satu baris satu nama. Vowli menyusun pesan WhatsApp untuk masing-masing, tinggal kirim.
          </p>
          <label className="vh-label" htmlFor="vh-guests">
            Coba tulis nama tamu kalian
          </label>
          <textarea
            id="vh-guests"
            className="vh-input"
            rows={4}
            value={text}
            maxLength={4000}
            onChange={(e) => {
              setText(e.target.value);
              setIndex(0);
            }}
          />
          <p className="vh-note" aria-live="polite">
            {guests.length > 0 ? `${guests.length} pesan siap dikirim.` : "Tulis minimal satu nama untuk melihat pesannya."}
          </p>
          <div role="group" aria-label="Gaya bahasa pesan" className="vh-chips vh-chips-deep">
            {STYLES.map((s) => (
              <button key={s} type="button" aria-pressed={style === s} onClick={() => setStyle(s)}>
                {WA_PRESET_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        <div className="vh-chat">
          <div className="vh-chat-people" role="group" aria-label="Pilih penerima">
            {(guests.length > 0 ? guests : [current]).slice(0, 12).map((g, i) => (
              <button key={`${g}-${i}`} type="button" aria-pressed={g === current} onClick={() => setIndex(i)}>
                {g}
              </button>
            ))}
          </div>
          <div className="vh-chat-body">
            <div className="vh-bubble" key={`${current}-${style}`}>
              <button type="button" className="vh-bubble-card" onClick={() => onOpenFor(current)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/katalog/mini/${theme.id}-240.webp`} alt="" width={240} height={427} loading="lazy" />
                <span>
                  <strong>Undangan Pernikahan {couple}</strong>
                  <span>Buka sebagai {current}</span>
                </span>
              </button>
              <p>{chatText(message)}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
