"use client";

import { useEffect, useRef } from "react";
import type { Station } from "@/lib/stations";

/** One honest question before an 18+ station plays. The answer is remembered in this browser only. */
export default function AgeGate({ station, onConfirm, onCancel }: { station: Station; onConfirm: () => void; onCancel: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="agegate-title" className="fixed inset-0 z-[100000] flex items-end justify-center bg-black/80 p-4 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-neutral-950 p-5 shadow-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: station.color }}>
          18+
        </p>
        <h2 id="agegate-title" className="mt-1 text-xl font-semibold" style={{ fontFamily: station.fontVar }}>
          {station.wordmark} is an adult brand.
        </h2>
        <p className="mt-2 text-sm text-white/65">The music is explicit and the stage may show adult art. Are you 18 or over?</p>
        <div className="mt-5 flex gap-2">
          <button ref={first} type="button" onClick={onConfirm} className="flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold" style={{ background: station.color, color: station.ink }}>
            I am 18 or over
          </button>
          <button type="button" onClick={onCancel} className="flex-1 rounded-lg border border-white/15 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10">
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
