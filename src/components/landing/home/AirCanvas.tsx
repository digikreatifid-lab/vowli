"use client";

import { useEffect, useRef } from "react";
import type { LandingTheme } from "@/components/landing/home/landingThemes";

interface Speck {
  x: number;
  y: number;
  /** Kedalaman 0..1: makin dekat makin besar dan cepat. */
  z: number;
  spin: number;
  turn: number;
  sway: number;
  vx: number;
  vy: number;
  color: string;
}

function drawSpeck(ctx: CanvasRenderingContext2D, kind: LandingTheme["air"]["kind"], s: Speck, t: number) {
  const size = 2 + s.z * 6;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = s.color;
  if (kind === "snow") {
    ctx.globalAlpha = 0.35 + s.z * 0.55;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "star" || kind === "mote") {
    ctx.globalAlpha = (0.25 + s.z * 0.6) * (0.55 + 0.45 * Math.sin(t / 700 + s.sway * 9));
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.globalAlpha = 0.55 + s.z * 0.4;
    ctx.rotate(s.turn);
    // Kelopak berputar: lebar berubah mengikuti putaran, seperti jatuh sungguhan.
    ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(s.turn * 1.7)), 1);
    const r = size * (kind === "leaf" ? 1.35 : 1.1);
    ctx.beginPath();
    if (kind === "leaf") {
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.35, -r * 0.35);
      ctx.lineTo(r, -r * 0.3);
      ctx.lineTo(r * 0.5, r * 0.2);
      ctx.lineTo(r * 0.55, r * 0.8);
      ctx.lineTo(0, r * 0.5);
      ctx.lineTo(-r * 0.55, r * 0.8);
      ctx.lineTo(-r * 0.5, r * 0.2);
      ctx.lineTo(-r, -r * 0.3);
      ctx.lineTo(-r * 0.35, -r * 0.35);
    } else {
      ctx.moveTo(0, -r);
      ctx.bezierCurveTo(r, -r * 0.7, r * 0.8, r * 0.7, 0, r);
      ctx.bezierCurveTo(-r * 0.8, r * 0.7, -r, -r * 0.7, 0, -r);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Efek khas tema (salju, kelopak, daun, bintang, kilau) di sekitar HP.
 * Gerakan kursor atau jari meniup butirannya. Mati saat tidak terlihat, saat
 * pengunjung memilih gerakan minimal, dan di HP bermemori kecil.
 */
export function AirCanvas({ air, running }: { air: LandingTheme["air"]; running: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !running) return;
    const nav = window.navigator as Navigator & { deviceMemory?: number };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) return;

    let w = 0;
    let h = 0;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const rises = air.kind === "mote";
    const still = air.kind === "star";
    const count = Math.round(Math.min(46, Math.max(16, (w * h) / 15000)) * (air.kind === "petal" || air.kind === "leaf" ? 0.55 : 1));
    const colors = air.colors.length > 0 ? air.colors : ["#FFFFFF"];
    const specks: Speck[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: Math.random(),
      spin: (Math.random() - 0.5) * 0.03,
      turn: Math.random() * 6.28,
      sway: Math.random() * 6.28,
      vx: 0,
      vy: 0,
      color: colors[i % colors.length] ?? "#FFFFFF",
    }));

    const wind = { x: -999, y: -999, dx: 0, dy: 0 };
    const host = canvas.parentElement;
    const onMove = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const nx = e.clientX - box.left;
      const ny = e.clientY - box.top;
      if (wind.x > -900) {
        wind.dx = nx - wind.x;
        wind.dy = ny - wind.y;
      }
      wind.x = nx;
      wind.y = ny;
    };
    host?.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(48, now - last) / 16.67;
      last = now;
      ctx.clearRect(0, 0, w, h);
      for (const s of specks) {
        const near = Math.max(0, 1 - Math.hypot(s.x - wind.x, s.y - wind.y) / 150);
        s.vx += wind.dx * near * 0.05;
        s.vy += wind.dy * near * 0.05;
        s.vx *= 0.94;
        s.vy *= 0.94;
        const fall = still ? 0 : (0.35 + s.z * 0.9) * (rises ? -0.45 : 1);
        s.x += (Math.sin(now / 1900 + s.sway) * (still ? 0.03 : 0.45) + s.vx) * dt;
        s.y += (fall + s.vy) * dt;
        s.turn += (s.spin + s.vx * 0.01) * dt;
        if (s.y > h + 14) s.y = -12;
        else if (s.y < -14) s.y = h + 12;
        if (s.x > w + 14) s.x = -12;
        else if (s.x < -14) s.x = w + 12;
        drawSpeck(ctx, air.kind, s, now);
      }
      wind.dx *= 0.8;
      wind.dy *= 0.8;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host?.removeEventListener("pointermove", onMove);
      ctx.clearRect(0, 0, w, h);
    };
  }, [air, running]);

  return <canvas ref={ref} aria-hidden="true" className="vh-air" />;
}
