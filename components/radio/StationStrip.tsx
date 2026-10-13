"use client";

import { Lock, Radio as RadioIcon } from "lucide-react";
import { STATIONS, type Station, type StationId } from "@/lib/stations";
import type { LiveState } from "@/lib/live/useLiveStation";

export default function StationStrip({
  current,
  onSelect,
  adultUnlocked,
  live,
}: {
  current: StationId;
  onSelect: (s: Station) => void;
  adultUnlocked: boolean;
  live: LiveState;
}) {
  return (
    <nav id="stations" aria-label="Stations" className="-mx-4 px-4">
      <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1 pt-1 snap-x">
        {STATIONS.map((s, i) => {
          const active = s.id === current;
          const locked = !!s.adult && !adultUnlocked;
          const onAir = active && live.status === "on-air";
          return (
            <li key={s.id} className="snap-start shrink-0">
              <button
                type="button"
                onClick={() => onSelect(s)}
                aria-pressed={active}
                title={`${s.wordmark} (key ${i + 1})`}
                className={`group relative flex h-12 min-w-[7.5rem] items-center gap-2 rounded-xl border px-3 text-left transition-colors ${
                  active ? "border-transparent" : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]"
                }`}
                style={
                  active
                    ? { background: s.color, color: s.ink, fontFamily: s.fontVar }
                    : { fontFamily: s.fontVar }
                }
              >
                {!active && (
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                )}
                <span className="flex flex-col leading-none">
                  <span className="text-sm font-semibold tracking-wide">{s.name}</span>
                  <span className={`mt-1 text-[10px] uppercase tracking-[0.18em] ${active ? "opacity-70" : "text-white/45"}`}>
                    {onAir ? "on air" : s.adult ? "18+" : s.id === "all" ? "shuffle" : "station"}
                  </span>
                </span>
                {locked && <Lock className="ml-auto h-3.5 w-3.5 opacity-70" aria-label="18+ locked" />}
                {onAir && <RadioIcon className="bradio-pulse ml-auto h-3.5 w-3.5" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
