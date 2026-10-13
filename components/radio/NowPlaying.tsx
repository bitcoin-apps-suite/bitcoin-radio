"use client";

import type { Station } from "@/lib/stations";
import { formatTime, type Track } from "@/lib/tracks";
import type { LiveState } from "@/lib/live/useLiveStation";

export default function NowPlaying({
  station,
  track,
  nextTrack,
  position,
  duration,
  live,
}: {
  station: Station;
  track: Track | null;
  nextTrack: Track | null;
  position: number;
  duration: number;
  live: LiveState;
}) {
  const onAir = live.status === "on-air";
  const pct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">{onAir ? "Live from bChatX" : "Now playing"}</p>
      <h1
        className="mt-1 text-balance break-words text-3xl font-semibold leading-[1.05] sm:text-4xl"
        style={{ fontFamily: station.fontVar }}
      >
        {onAir ? `${station.wordmark} · ON AIR` : track?.title ?? station.wordmark}
      </h1>
      <p className="mt-2 text-sm text-white/65">
        {onAir ? (
          <>A host is live in the {station.name} room. The playlist resumes when the Space ends.</>
        ) : track ? (
          <>
            <span style={{ color: station.color }}>{track.artist}</span>
            {track.bpm ? <span className="text-white/40"> · {track.bpm} BPM</span> : null}
            {track.host === "bradio" ? null : <span className="text-white/40"> · {track.host}</span>}
          </>
        ) : (
          station.tagline
        )}
      </p>

      {!onAir && (
        <div className="mt-4">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: station.color, transition: "width 0.5s linear" }} />
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-[11px] text-white/45">
            <span>{formatTime(position)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      )}

      {!onAir && nextTrack && (
        <p className="mt-3 truncate text-xs text-white/50">
          <span className="uppercase tracking-[0.18em] text-white/35">next</span> &nbsp;{nextTrack.title}
          <span className="text-white/35"> · {nextTrack.artist}</span>
        </p>
      )}
    </div>
  );
}
