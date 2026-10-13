"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const MQ = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia(MQ);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const useReducedMotion = () => useSyncExternalStore(subscribeMotion, () => window.matchMedia(MQ).matches, () => false);

/**
 * A level meter driven by the player's AnalyserNode. Every track we stream sends CORS headers, so
 * the analyser sees real audio; if it ever reads silence while playing (a tainted source, a browser
 * without Web Audio) it falls back to a cheap CSS animation rather than fighting it. Reduced motion:
 * a static bar set.
 */
export default function Meter({
  analyser,
  playing,
  bars = 28,
  className = "",
}: {
  analyser: AnalyserNode | null;
  playing: boolean;
  bars?: number;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // Set from the draw loop when the analyser reads silence while playing (a tainted source).
  const [tainted, setTainted] = useState(false);
  const reduced = useReducedMotion();
  const fallback = !analyser || tainted;

  useEffect(() => {
    const c = canvas.current;
    if (!c || !analyser) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    let raf = 0;
    let silentSince: number | null = null;
    let last = 0;
    const color = () => getComputedStyle(document.documentElement).getPropertyValue("--station").trim() || "#f7931a";

    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      // Reduced motion: 4 fps, no sweep.
      if (reduced && t - last < 250) return;
      last = t;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = c.clientWidth, h = c.clientHeight;
      if (c.width !== w * dpr || c.height !== h * dpr) {
        c.width = w * dpr;
        c.height = h * dpr;
      }
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      if (playing) {
        if (sum === 0) {
          if (silentSince === null) silentSince = t;
          else if (t - silentSince > 2500) setTainted(true);
        } else {
          silentSince = null;
          setTainted(false);
        }
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const gap = 3;
      const bw = (w - gap * (bars - 1)) / bars;
      ctx.fillStyle = color();
      // Log-ish spread across the usable bins (skip the DC bin, stop around 12 kHz).
      const usable = Math.floor(data.length * 0.55);
      for (let i = 0; i < bars; i++) {
        const a = Math.floor(Math.pow(i / bars, 1.6) * usable) + 1;
        const b = Math.max(a + 1, Math.floor(Math.pow((i + 1) / bars, 1.6) * usable) + 1);
        let m = 0;
        for (let k = a; k < b && k < data.length; k++) m = Math.max(m, data[k]);
        const v = Math.pow(m / 255, 1.3);
        const bh = Math.max(2, v * h);
        ctx.globalAlpha = 0.35 + 0.65 * v;
        ctx.fillRect(i * (bw + gap), h - bh, bw, bh);
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [analyser, playing, bars, reduced]);

  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <canvas ref={canvas} className={`h-full w-full ${fallback ? "opacity-0" : "opacity-100"} transition-opacity`} />
      {fallback && playing && (
        <div className="absolute inset-0 flex items-end gap-[3px]">
          {Array.from({ length: bars }, (_, i) => (
            <span
              key={i}
              className="bradio-fakebar flex-1 rounded-t-sm bg-station"
              style={{ height: `${30 + ((i * 37) % 60)}%`, animationDelay: `${(i * 97) % 1100}ms`, animationDuration: `${900 + ((i * 53) % 600)}ms` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
