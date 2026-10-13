"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { Station } from "@/lib/stations";
import type { LiveState } from "@/lib/live/useLiveStation";
import { formatTime } from "@/lib/tracks";
import Meter from "./Meter";

type Probe = { framable: boolean; reason: string; ancestors?: string[] };

/**
 * The visual channel. Each brand has a chrome-free /stage page; we frame it when the brand's CSP
 * lets us (checked by /api/stage, since a blocked iframe is indistinguishable from an empty one).
 * Otherwise: the brand's colour field with the live meter, and a quiet note saying why.
 */
export default function Stage({
  station,
  analyser,
  playing,
  live,
  listening,
  compact,
}: {
  station: Station;
  analyser: AnalyserNode | null;
  playing: boolean;
  live: LiveState;
  listening: number;
  compact: boolean;
}) {
  // Keyed on the station so a switch shows "checking" without a reset-in-effect.
  const [probed, setProbed] = useState<{ id: string; probe: Probe } | null>(null);
  const probe = probed?.id === station.id ? probed.probe : null;

  useEffect(() => {
    if (!station.stage) return;
    let gone = false;
    fetch(`/api/stage/${station.id}`)
      .then((r) => r.json())
      .then((p: Probe) => {
        if (!gone) setProbed({ id: station.id, probe: p });
      })
      .catch(() => {
        if (!gone) setProbed({ id: station.id, probe: { framable: false, reason: "unreachable" } });
      });
    return () => {
      gone = true;
    };
  }, [station]);

  const framed = !!station.stage && probe?.framable === true;
  const onAir = live.status === "on-air";

  return (
    <section
      id="live"
      aria-label={`${station.name} stage`}
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-black ${compact ? "aspect-[16/9]" : "aspect-[16/10] lg:aspect-[16/9]"}`}
    >
      {framed ? (
        <iframe
          key={station.stage}
          src={station.stage}
          title={`${station.name} stage`}
          className="absolute inset-0 h-full w-full border-0"
          allow="autoplay; fullscreen"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(120% 90% at 50% 110%, ${station.color}33 0%, ${station.color}0d 45%, #000 100%)`,
          }}
        >
          <div className="absolute inset-x-6 bottom-16 top-1/3 sm:inset-x-10">
            <Meter analyser={analyser} playing={playing} className="h-full w-full" />
          </div>
          <div className="absolute left-5 top-5 sm:left-7 sm:top-7">
            <p className="font-station text-2xl leading-none tracking-wide sm:text-4xl" style={{ fontFamily: station.fontVar, color: station.color }}>
              {station.wordmark}
            </p>
            <p className="mt-2 max-w-xs text-xs text-white/55 sm:text-sm">{station.tagline}</p>
          </div>
        </div>
      )}

      {/* LIVE / ON AIR badge with the listener's own clock. */}
      <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] backdrop-blur">
        <span className={`h-2 w-2 rounded-full ${onAir ? "bg-red-500 bradio-pulse" : playing ? "bradio-pulse" : "opacity-40"}`} style={onAir ? undefined : { background: station.color }} aria-hidden="true" />
        <span className={onAir ? "text-red-400" : ""}>{onAir ? "on air" : "live"}</span>
        <span className="font-mono text-white/70 normal-case tracking-normal">{formatTime(listening)}</span>
        {onAir && <span className="text-white/60 normal-case tracking-normal">· {live.listeners} listening</span>}
      </div>

      {/* Why there is no picture, and the way to the real thing. */}
      {station.stage && !framed && (
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/55">
          <span>
            {probe === null
              ? "Checking the stage…"
              : probe.reason === "frame-ancestors"
                ? `Stage blocked: ${new URL(station.stage).host} only lets ${(probe.ancestors ?? []).filter((a) => !a.startsWith("'")).map((a) => a.replace(/^https?:\/\//, "")).join(", ") || "itself"} frame it.`
                : probe.reason === "unreachable"
                  ? "Stage unreachable right now."
                  : "Stage refused framing."}
          </span>
          <a href={station.stage} target="_blank" rel="noopener noreferrer" className="pointer-events-auto inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-white/80 hover:bg-white/20">
            Open stage <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </section>
  );
}
