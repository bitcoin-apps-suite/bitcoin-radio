"use client";

import { useCallback, useEffect, useState } from "react";
import { useFrame } from "@/lib/framed";
import { useLiveStation } from "@/lib/live/useLiveStation";
import { useRadioPlayer } from "@/lib/player/useRadioPlayer";
import { STATIONS, type Station, type StationId } from "@/lib/stations";
import { WalletProvider } from "@/lib/wallet/WalletContext";
import AgeGate from "./AgeGate";
import NowPlaying from "./NowPlaying";
import Pay from "./Pay";
import Schedule from "./Schedule";
import Stage from "./Stage";
import StationStrip from "./StationStrip";
import Transport from "./Transport";

/** Hex colour + alpha (0-1) -> 8-digit hex. */
const withAlpha = (hex: string, a: number) => `${hex}${Math.round(a * 255).toString(16).padStart(2, "0")}`;

export default function Radio() {
  const frame = useFrame();
  const player = useRadioPlayer();
  const { station } = player;
  const [gate, setGate] = useState<Station | null>(null);

  // Live relay: only arm once the listener has pressed play.
  const armed = player.mode !== "idle";
  const live = useLiveStation(station.id, armed, player.attachStream, player.detachStream);

  // Paint the brand.
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--station", station.color);
    root.setProperty("--station-ink", station.ink);
    root.setProperty("--station-soft", withAlpha(station.color, 0.18));
    root.setProperty("--font-station", station.fontVar);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", "#000000");
  }, [station]);

  const select = useCallback(
    (s: Station) => {
      if (s.adult && !player.adultUnlocked) {
        setGate(s);
        return;
      }
      player.setStation(s.id);
    },
    [player],
  );

  // The Bitcoin OS menu bar talks to the player through window events (components/TopMenuBar.tsx).
  useEffect(() => {
    const onStation = (e: Event) => {
      const id = (e as CustomEvent<StationId>).detail;
      const s = STATIONS.find((x) => x.id === id);
      if (s) select(s);
    };
    const onCmd = (e: Event) => {
      switch ((e as CustomEvent<string>).detail) {
        case "toggle":
          player.toggle();
          break;
        case "next":
          player.next();
          break;
        case "prev":
          player.prev();
          break;
        case "mute":
          player.toggleMute();
          break;
        case "lock18":
          player.setAdultUnlocked(false);
          if (station.adult) player.setStation("all");
          break;
      }
    };
    window.addEventListener("bradio:station", onStation);
    window.addEventListener("bradio:cmd", onCmd);
    return () => {
      window.removeEventListener("bradio:station", onStation);
      window.removeEventListener("bradio:cmd", onCmd);
    };
  }, [player, select, station.adult]);

  const compact = frame.compact;

  return (
    <WalletProvider>
      <main className={`mx-auto w-full max-w-6xl px-4 ${compact ? "bradio-framed" : "bradio-standalone"}`}>
        <header className="flex items-center justify-between py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md text-sm font-bold text-station-ink" style={{ background: "var(--station)" }} aria-hidden="true">
              b
            </span>
            <p className="text-sm font-semibold tracking-wide">
              bRadio <span className="text-white/40">· the b0ase label on air</span>
            </p>
          </div>
          <p className="hidden text-[11px] uppercase tracking-[0.2em] text-white/40 sm:block">stations are brands</p>
        </header>

        <StationStrip current={station.id} onSelect={select} adultUnlocked={player.adultUnlocked} live={live} />

        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="min-w-0">
            <Stage station={station} analyser={player.analyser} playing={player.playing} live={live} listening={player.listening} compact={compact} />
            {!compact && <Schedule current={station.id} adultUnlocked={player.adultUnlocked} onSelect={select} />}
          </div>
          <aside className="min-w-0 lg:sticky lg:top-16">
            <NowPlaying station={station} track={player.track} nextTrack={player.nextTrack} position={player.position} duration={player.duration} live={live} />
            <Transport player={player} compact={compact} />
            <Pay station={station} track={player.track} />
            {live.status === "unconfigured" && (
              <p className="mt-3 text-[11px] text-white/35">Live relays are off on this deployment (LIVEKIT_* not set). Stations play their playlists.</p>
            )}
            {compact && (
              <div className="mt-6">
                <Schedule current={station.id} adultUnlocked={player.adultUnlocked} onSelect={select} />
              </div>
            )}
          </aside>
        </div>

        <footer className="mt-10 border-t border-white/10 py-6 text-[11px] text-white/35">
          <p>
            Every track is a b0ase brand&apos;s own work, streamed from the brand&apos;s site. Hosts go live from their brand&apos;s room on{" "}
            <a href="https://www.bchatx.com" className="underline decoration-white/20 hover:text-white/70" target="_blank" rel="noopener noreferrer">
              bChatX
            </a>
            ; bRadio relays the Space, listen-only. Pay with any BRC-100 wallet: bWalletX first.
          </p>
        </footer>
      </main>

      {gate && (
        <AgeGate
          station={gate}
          onConfirm={() => {
            player.setAdultUnlocked(true);
            player.setStation(gate.id);
            setGate(null);
          }}
          onCancel={() => setGate(null)}
        />
      )}
    </WalletProvider>
  );
}
