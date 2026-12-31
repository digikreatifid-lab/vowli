"use client";

import { useState } from "react";
import type { LandingTheme } from "@/components/landing/home/landingThemes";
import { formatIndonesianDateLong } from "@/lib/format";

type Answer = "hadir" | "berhalangan" | null;

/** Tiga hal yang dialami tamu: pesan WhatsApp, lokasi dan tanggal, lalu jawaban hadir yang bisa dicoba. */
export function GuestPanels({ theme, bride, groom, date }: { theme: LandingTheme; bride: string; groom: string; date: string }) {
  const [answer, setAnswer] = useState<Answer>(null);
  const day = formatIndonesianDateLong(date);
  const rows: ReadonlyArray<{ name: string; coming: boolean; say: string }> = [
    { name: "Pak Hendra", coming: true, say: "Hadir, 2 orang" },
    { name: "Keluarga Wijaya", coming: true, say: "Hadir, 4 orang" },
    {
      name: "Tante Rina",
      coming: answer === "hadir",
      say: answer === "hadir" ? "Hadir, 2 orang" : answer === "berhalangan" ? "Berhalangan" : "Belum menjawab",
    },
  ];

  return (
    <section className="vk-section">
      <h2 className="vk-h2 vk-h2-short">Setelah jadi, begini tamu menerimanya</h2>
      <div className="vk-panels">
        <article>
          <div className="vk-panel" data-tint="chat">
            <div className="vk-bubble">
              Halo Tante Rina, kami mengundang Tante ke pernikahan kami, {bride} dan {groom}, pada {day}.
              <div className="vk-link-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/katalog/mini/${theme.id}-240.webp`} alt="" loading="lazy" />
                <div>
                  <strong>
                    {bride} &amp; {groom}
                  </strong>
                  <small>vowli.art</small>
                </div>
              </div>
            </div>
          </div>
          <h3>Pesan WhatsApp atas nama tamu</h3>
          <p>Tiap tamu mendapat pesan dan tautan sendiri, jadi terasa diundang langsung.</p>
        </article>

        <article>
          <div className="vk-panel" data-tint="map">
            <div className="vk-map">
              <svg viewBox="0 0 320 120" role="img" aria-label="Contoh peta menuju lokasi acara">
                <path d="M-10 88 C60 70 96 104 160 78 S270 34 340 46" fill="none" stroke="#fff" strokeWidth="16" />
                <path d="M70 -10 C84 40 60 80 92 130" fill="none" stroke="#fff" strokeWidth="10" />
                <path d="M228 -10 C214 30 236 90 222 130" fill="none" stroke="#fff" strokeWidth="10" />
                <path d="M-10 26 C40 20 52 40 72 34" fill="none" stroke="#c9dfe8" strokeWidth="12" />
                <path d="M160 74 c-12 -16 -18 -24 -18 -33 a18 18 0 0 1 36 0 c0 9 -6 17 -18 33 z" fill="#6a1b3f" />
                <circle cx="160" cy="41" r="6.5" fill="#fff" />
              </svg>
              <div>
                <strong>Taman Kenanga, Bandung</strong>
                <span>{day}, pukul 11.00</span>
                <div className="vk-map-links">
                  <span>Buka peta</span>
                  <span>Simpan ke kalender</span>
                </div>
              </div>
            </div>
          </div>
          <h3>Tahu jalan, ingat tanggalnya</h3>
          <p>Lokasi terbuka di Google Maps dan tanggalnya masuk ke kalender tamu.</p>
        </article>

        <article>
          <div className="vk-panel" data-tint="rsvp">
            <div className="vk-list">
              <div>
                <strong>Daftar hadir</strong>
                <strong aria-live="polite">{answer === "hadir" ? 8 : 6} orang</strong>
              </div>
              <ul>
                {rows.map((r) => (
                  <li key={r.name}>
                    <span>{r.name}</span>
                    <span data-coming={r.coming}>{r.say}</span>
                  </li>
                ))}
              </ul>
              <div role="group" aria-labelledby="vk-try-rsvp" className="vk-answers">
                <span id="vk-try-rsvp">Coba jawab sebagai Tante Rina:</span>
                <button type="button" aria-pressed={answer === "hadir"} onClick={() => setAnswer("hadir")}>
                  Hadir
                </button>
                <button type="button" aria-pressed={answer === "berhalangan"} onClick={() => setAnswer("berhalangan")}>
                  Berhalangan
                </button>
              </div>
            </div>
          </div>
          <h3>Jawaban tamu langsung tercatat</h3>
          <p>Kalian tahu berapa yang datang sebelum memesan katering. Ada di paket Pro dan Gold.</p>
        </article>
      </div>
    </section>
  );
}
