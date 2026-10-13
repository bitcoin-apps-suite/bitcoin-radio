"use client";

import { useEffect, useState } from "react";
import { BRAND_STATIONS, type Station, type StationId } from "@/lib/stations";
import { formatTime, tracksFor } from "@/lib/tracks";

/**
 * The programme. Each station's show is its playlist; the clock picks a featured station per hour
 * (the brands rotate, 18+ ones only when unlocked). Display plus a one-tap tune-in: it never
 * switches the listener's station by itself.
 */
export default function Schedule({
  current,
  adultUnlocked,
  onSelect,
}: {
  current: StationId;
  adultUnlocked: boolean;
  onSelect: (s: Station) => void;
}) {
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setHour(new Date().getHours());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const rotation = BRAND_STATIONS.filter((s) => !s.adult || adultUnlocked);
  const featured = hour === null ? null : rotation[hour % rotation.length];

  return (
    <section id="schedule" aria-label="Programme" className="mt-8">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">Programme</h2>
        {featured && hour !== null && (
          <p className="text-xs text-white/50">
            This hour ({String(hour).padStart(2, "0")}:00): <span style={{ color: featured.color }}>{featured.name}</span>
            {featured.id !== current && (
              <button type="button" onClick={() => onSelect(featured)} className="ml-2 rounded-md bg-white/10 px-2 py-0.5 text-white/80 hover:bg-white/20">
                Tune in
              </button>
            )}
          </p>
        )}
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {BRAND_STATIONS.map((s) => {
          const list = tracksFor(s.id, true);
          const total = list.reduce((a, t) => a + t.duration, 0);
          const locked = !!s.adult && !adultUnlocked;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onSelect(s)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition hover:bg-white/[0.06] ${s.id === current ? "border-white/30 bg-white/[0.06]" : "border-white/10"}`}
              >
                <span className="h-8 w-1 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium" style={{ fontFamily: s.fontVar }}>
                    {s.wordmark}
                  </span>
                  <span className="block truncate text-[11px] text-white/45">{s.tagline}</span>
                </span>
                <span className="shrink-0 text-right font-mono text-[11px] text-white/45">
                  {list.length} tracks
                  <br />
                  {formatTime(total)}
                  {locked && <span className="block text-white/35">18+</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
