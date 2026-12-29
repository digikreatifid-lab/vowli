"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Cover } from "@/components/landing/home/Fan";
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
  bride,
  groom,
  slug,
  date,
  onOpenFor,
}: {
  theme: LandingTheme;
  bride: string;
  groom: string;
  slug: string;
  date: string;
  onOpenFor: (guest: string) => void;
}) {
  const couple = `${bride} & ${groom}`;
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
    <section id="sebar" className="vh-section vh-send">
      <div>
        <h2 className="vh-h2">Tiap tamu menerima pesan dengan namanya sendiri</h2>
        <label className="vh-lead" htmlFor="vh-guests">
          Tulis nama tamu, satu baris satu nama. Pesan WhatsApp untuk masing-masing langsung tersusun.
        </label>
        <textarea
          id="vh-guests"
          className="vh-guests"
          rows={4}
          value={text}
          maxLength={4000}
          spellCheck={false}
          onChange={(e) => {
            setText(e.target.value);
            setIndex(0);
          }}
        />
        <p className="vh-note" aria-live="polite">
          {guests.length > 0 ? `${guests.length} pesan siap dikirim` : "Tulis minimal satu nama untuk melihat pesannya"}
        </p>
      </div>

      <div className="vh-letter">
        <div className="vh-tabs" role="group" aria-label="Gaya bahasa pesan">
          {STYLES.map((s) => (
            <button key={s} type="button" aria-pressed={style === s} onClick={() => setStyle(s)}>
              {WA_PRESET_LABELS[s]}
            </button>
          ))}
        </div>
        <div className="vh-bubble" key={`${current}-${style}`}>
          <button type="button" className="vh-bubble-card" onClick={() => onOpenFor(current)}>
            <Cover theme={theme} bride={bride} groom={groom} sizes="90px" />
            <span>
              <strong>Undangan pernikahan {couple}</strong>
              <span>Buka sebagai {current}</span>
            </span>
          </button>
          <p>{chatText(message)}</p>
        </div>
        {guests.length > 1 && (
          <div className="vh-people" role="group" aria-label="Lihat pesan untuk tamu lain">
            {guests.slice(0, 6).map((g, i) => (
              <button key={`${g}-${i}`} type="button" aria-pressed={i === Math.min(index, guests.length - 1)} onClick={() => setIndex(i)}>
                {g}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
