"use client";

import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import { useGuest } from "@/lib/i18n/GuestLangProvider";

function compute(isoDate: string, utcOffset: string) {
  const target = new Date(`${isoDate}T08:00:00${utcOffset}`).getTime();
  const diff = Number.isNaN(target) ? 0 : Math.max(0, target - Date.now());
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

/**
 * Hitung mundur yang berdetak sendiri: state-nya terkurung di komponen ini,
 * jadi satu detik sekali hanya 4 kotak yang dirender ulang, bukan seluruh halaman undangan.
 */
export function CountdownTiles({
  heroDate,
  utcOffset = "+07:00",
  tileStyle,
  digitStyle,
  labelStyle,
}: {
  heroDate: string;
  utcOffset?: string;
  tileStyle: CSSProperties;
  digitStyle?: CSSProperties;
  labelStyle: CSSProperties;
}) {
  const { t } = useGuest();
  const [c, setC] = useState(() => compute(heroDate, utcOffset));
  useEffect(() => {
    setC(compute(heroDate, utcOffset));
    const id = window.setInterval(() => setC(compute(heroDate, utcOffset)), 1000);
    return () => window.clearInterval(id);
  }, [heroDate, utcOffset]);

  const units = [
    { label: t("Hari"), val: c.days },
    { label: t("Jam"), val: c.hours },
    { label: t("Menit"), val: c.minutes },
    { label: t("Detik"), val: c.seconds },
  ];
  return (
    <div className="grid grid-cols-4 gap-2.5 max-w-[330px] mx-auto tabular-nums">
      {units.map((unit) => (
        <div key={unit.label} className="rounded-xl py-3 px-1 shadow-md" style={tileStyle}>
          <div className="text-2xl font-bold leading-none" style={digitStyle}>
            {String(unit.val).padStart(2, "0")}
          </div>
          <div className="text-[10px] font-semibold uppercase tracking-wider mt-1" style={labelStyle}>
            {unit.label}
          </div>
        </div>
      ))}
    </div>
  );
}
