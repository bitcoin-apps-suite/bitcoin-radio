"use client";

import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import type { RadioPlayer } from "@/lib/player/useRadioPlayer";

export default function Transport({ player, compact }: { player: RadioPlayer; compact: boolean }) {
  const live = player.mode === "live";
  const vol = player.muted ? 0 : player.volume;
  return (
    <div className="mt-5">
      <div className="flex items-center justify-center gap-3 sm:justify-start">
        <button
          type="button"
          onClick={player.prev}
          disabled={live}
          aria-label="Previous track"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/80 transition hover:bg-white/10 disabled:opacity-30"
        >
          <SkipBack className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={player.toggle}
          aria-label={player.playing ? "Pause" : "Play"}
          aria-pressed={player.playing}
          className="flex h-16 w-16 items-center justify-center rounded-full text-station-ink shadow-lg transition active:scale-95"
          style={{ background: "var(--station)", boxShadow: "0 10px 40px var(--station-soft)" }}
        >
          {player.playing ? <Pause className="h-7 w-7" /> : <Play className="ml-0.5 h-7 w-7" />}
        </button>
        <button
          type="button"
          onClick={player.next}
          disabled={live}
          aria-label="Next track"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/80 transition hover:bg-white/10 disabled:opacity-30"
        >
          <SkipForward className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button type="button" onClick={player.toggleMute} aria-label={player.muted ? "Unmute" : "Mute"} className="text-white/70 hover:text-white">
          {player.muted || player.volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={vol}
          onChange={(e) => player.setVolume(parseFloat(e.target.value))}
          aria-label="Volume"
          className="bradio-range"
          style={{ ["--fill" as string]: `${vol * 100}%` }}
        />
        <span className="w-9 text-right font-mono text-[11px] text-white/45">{Math.round(vol * 100)}</span>
      </div>

      {!compact && (
        <p className="mt-3 hidden text-[11px] text-white/35 md:block">
          <kbd className="rounded bg-white/10 px-1">space</kbd> play · <kbd className="rounded bg-white/10 px-1">→</kbd> next · <kbd className="rounded bg-white/10 px-1">←</kbd> back · <kbd className="rounded bg-white/10 px-1">↑↓</kbd> volume · <kbd className="rounded bg-white/10 px-1">m</kbd> mute · <kbd className="rounded bg-white/10 px-1">1–7</kbd> station
        </p>
      )}
    </div>
  );
}
