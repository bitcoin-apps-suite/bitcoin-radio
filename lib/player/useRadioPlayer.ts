"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STATIONS, stationById, type Station, type StationId } from "@/lib/stations";
import { trackById, tracksFor, type Track } from "@/lib/tracks";
import { draw, makeBag, type ShuffleBag } from "./shuffle";

/**
 * The radio engine: two <audio> decks behind Web Audio gains so tracks crossfade (2.5 s) and the
 * volume is a gain, not `audio.volume` (which iOS ignores). Shuffle is a per-station bag with no
 * repeats; station and volume persist in localStorage; the Media Session API gets now-playing and
 * lock-screen controls; the keyboard drives it.
 *
 * Live relays (LiveKit) plug into the same graph: `attachStream` routes a MediaStream through the
 * master gain and ducks the decks, `detachStream` brings the playlist back.
 */

export const CROSSFADE_SECONDS = 2.5;
const LS_STATION = "bradio.station";
const LS_VOLUME = "bradio.volume";
const LS_ADULT = "bradio.adult";

export type PlayerMode = "idle" | "playlist" | "live";

export interface RadioPlayer {
  station: Station;
  setStation: (id: StationId) => void;
  track: Track | null;
  nextTrack: Track | null;
  playing: boolean;
  mode: PlayerMode;
  /** Seconds into the current track, and its length. */
  position: number;
  duration: number;
  volume: number;
  setVolume: (v: number) => void;
  muted: boolean;
  toggleMute: () => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  adultUnlocked: boolean;
  setAdultUnlocked: (on: boolean) => void;
  /** Seconds since the listener pressed play this session. */
  listening: number;
  /** The analyser feeding the meter; null until the graph exists. */
  analyser: AnalyserNode | null;
  /** True when the browser gave us a working Web Audio graph (meter can read real levels). */
  graphReady: boolean;
  /** Live relay hooks (lib/live/useLiveStation.ts). */
  attachStream: (stream: MediaStream) => void;
  detachStream: () => void;
  playlist: Track[];
}

interface Deck {
  el: HTMLAudioElement;
  gain: GainNode | null;
  src: MediaElementAudioSourceNode | null;
  trackId: string | null;
}

const readLS = (k: string) => {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(k);
  } catch {
    return null;
  }
};
const writeLS = (k: string, v: string) => {
  try {
    window.localStorage.setItem(k, v);
  } catch {
    /* private mode: fine */
  }
};

export function useRadioPlayer(): RadioPlayer {
  const [stationId, setStationId] = useState<StationId>("all");
  const [adultUnlocked, setAdult] = useState(false);
  const [trackId, setTrackId] = useState<string | null>(null);
  const [nextId, setNextId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<PlayerMode>("idle");
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [listening, setListening] = useState(0);
  const [graphReady, setGraphReady] = useState(false);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  const decks = useRef<[Deck, Deck] | null>(null);
  const active = useRef(0); // which deck is audible
  const ctx = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  const liveSrc = useRef<MediaStreamAudioSourceNode | null>(null);
  const bag = useRef<ShuffleBag>(makeBag([]));
  const history = useRef<string[]>([]);
  const fading = useRef(false);
  const wantPlaying = useRef(false);
  const startedAt = useRef<number | null>(null);
  const stationRef = useRef(stationId);
  const adultRef = useRef(adultUnlocked);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);

  // ── Restore prefs ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const s = readLS(LS_STATION);
    if (s && STATIONS.some((x) => x.id === s)) setStationId(s as StationId);
    const v = parseFloat(readLS(LS_VOLUME) ?? "");
    if (Number.isFinite(v) && v >= 0 && v <= 1) setVolumeState(v);
    setAdult(readLS(LS_ADULT) === "1");
  }, []);

  const station = useMemo(() => stationById(stationId), [stationId]);
  const playlist = useMemo(() => tracksFor(stationId, adultUnlocked), [stationId, adultUnlocked]);

  // ── Decks (created once, on the client) ─────────────────────────────────────────
  useEffect(() => {
    if (decks.current) return;
    const mk = (): Deck => {
      const el = new Audio();
      el.crossOrigin = "anonymous";
      el.preload = "auto";
      el.setAttribute("playsinline", "");
      return { el, gain: null, src: null, trackId: null };
    };
    decks.current = [mk(), mk()];
  }, []);

  /** Build the Web Audio graph on first user gesture. Falls back to plain elements if it fails. */
  const ensureGraph = useCallback(() => {
    if (ctx.current || !decks.current) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const c = new AC();
      const m = c.createGain();
      m.gain.value = mutedRef.current ? 0 : volumeRef.current;
      const an = c.createAnalyser();
      an.fftSize = 256;
      an.smoothingTimeConstant = 0.82;
      m.connect(an);
      an.connect(c.destination);
      for (const d of decks.current) {
        d.src = c.createMediaElementSource(d.el);
        d.gain = c.createGain();
        d.gain.gain.value = 0;
        d.src.connect(d.gain);
        d.gain.connect(m);
      }
      ctx.current = c;
      master.current = m;
      setAnalyser(an);
      setGraphReady(true);
    } catch {
      ctx.current = null;
    }
  }, []);

  const applyVolume = useCallback(() => {
    const v = mutedRef.current ? 0 : volumeRef.current;
    if (master.current && ctx.current) {
      master.current.gain.setTargetAtTime(v, ctx.current.currentTime, 0.02);
    } else if (decks.current) {
      for (const d of decks.current) d.el.volume = v;
    }
  }, []);

  const setDeckGain = useCallback((d: Deck, to: number, seconds: number) => {
    if (d.gain && ctx.current) {
      const now = ctx.current.currentTime;
      d.gain.gain.cancelScheduledValues(now);
      d.gain.gain.setValueAtTime(d.gain.gain.value, now);
      d.gain.gain.linearRampToValueAtTime(to, now + seconds);
    } else {
      // No graph: cheap step fade on element volume (not iOS, but iOS has the graph).
      const v = mutedRef.current ? 0 : volumeRef.current;
      d.el.volume = to * v;
    }
  }, []);

  // ── Shuffle bag per station / catalogue ──────────────────────────────────────────
  useEffect(() => {
    stationRef.current = stationId;
    adultRef.current = adultUnlocked;
    bag.current = makeBag(playlist.map((t) => t.id));
    // Pre-pick what comes next for the "next up" line.
    const d = draw(bag.current, trackId ?? undefined);
    bag.current = d.bag;
    setNextId(d.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stationId, adultUnlocked, playlist]);

  const pickNext = useCallback((avoid?: string) => {
    if (nextId && nextId !== avoid && trackById(nextId)) {
      const id = nextId;
      const d = draw(bag.current, id);
      bag.current = d.bag;
      setNextId(d.id);
      return id;
    }
    const d = draw(bag.current, avoid);
    bag.current = d.bag;
    const after = draw(bag.current, d.id ?? undefined);
    bag.current = after.bag;
    setNextId(after.id);
    return d.id;
  }, [nextId]);

  // ── Load + crossfade ────────────────────────────────────────────────────────────
  const loadInto = useCallback((deck: Deck, t: Track) => {
    deck.trackId = t.id;
    // Already preloaded onto this deck (the "next up" effect): keep the buffer.
    if (deck.el.src === new URL(t.url, window.location.href).href) return;
    deck.el.src = t.url;
    deck.el.load();
  }, []);

  /** Start `t` on the idle deck, fading from the active one. */
  const startTrack = useCallback(
    (t: Track, fade = CROSSFADE_SECONDS) => {
      if (!decks.current) return;
      ensureGraph();
      void ctx.current?.resume();
      const outIdx = active.current;
      const inIdx = 1 - outIdx;
      const out = decks.current[outIdx];
      const inn = decks.current[inIdx];
      fading.current = true;
      loadInto(inn, t);
      inn.el.currentTime = 0;
      setDeckGain(inn, 0, 0);
      const p = inn.el.play();
      if (p) p.catch(() => {
        /* autoplay refused: the user taps play */
        setPlaying(false);
        wantPlaying.current = false;
      });
      setDeckGain(inn, 1, fade);
      if (out.trackId) {
        setDeckGain(out, 0, fade);
        window.setTimeout(() => {
          out.el.pause();
          out.trackId = null;
          out.el.removeAttribute("src");
          out.el.load();
          fading.current = false;
        }, fade * 1000 + 50);
      } else {
        fading.current = false;
      }
      active.current = inIdx;
      setTrackId(t.id);
      setDuration(t.duration);
      setPosition(0);
      if (t.id) history.current.push(t.id);
      if (history.current.length > 50) history.current.shift();
    },
    [ensureGraph, loadInto, setDeckGain],
  );

  const advance = useCallback(() => {
    const id = pickNext(trackId ?? undefined);
    const t = id ? trackById(id) : undefined;
    if (t) startTrack(t);
  }, [pickNext, startTrack, trackId]);

  // Watch the active deck: position, crossfade trigger, ended safety net.
  useEffect(() => {
    if (!decks.current) return;
    const ds = decks.current;
    const onTime = (e: Event) => {
      const el = e.currentTarget as HTMLAudioElement;
      const d = ds[active.current];
      if (el !== d.el || mode === "live") return;
      setPosition(el.currentTime);
      if (Number.isFinite(el.duration) && el.duration > 0) setDuration(el.duration);
      const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : (trackById(d.trackId ?? "")?.duration ?? 0);
      const remaining = total - el.currentTime;
      if (!fading.current && wantPlaying.current && remaining <= CROSSFADE_SECONDS && remaining > 0) {
        // Preload is already done (next deck loaded on start); fade now.
        advance();
      }
    };
    const onEnded = (e: Event) => {
      const el = e.currentTarget as HTMLAudioElement;
      if (el !== ds[active.current].el || mode === "live") return;
      if (wantPlaying.current && !fading.current) advance();
    };
    const onError = (e: Event) => {
      const el = e.currentTarget as HTMLAudioElement;
      if (el !== ds[active.current].el) return;
      // Skip a broken file rather than stall the station.
      if (wantPlaying.current) advance();
    };
    for (const d of ds) {
      d.el.addEventListener("timeupdate", onTime);
      d.el.addEventListener("ended", onEnded);
      d.el.addEventListener("error", onError);
    }
    return () => {
      for (const d of ds) {
        d.el.removeEventListener("timeupdate", onTime);
        d.el.removeEventListener("ended", onEnded);
        d.el.removeEventListener("error", onError);
      }
    };
  }, [advance, mode]);

  // Preload the next track onto the idle deck once the current one is rolling.
  useEffect(() => {
    if (!decks.current || !nextId || !playing) return;
    const idle = decks.current[1 - active.current];
    const t = trackById(nextId);
    if (t && !idle.trackId && !fading.current) {
      // Only set src; do not mark trackId (that marks "audible").
      if (idle.el.src !== t.url) {
        idle.el.src = t.url;
        idle.el.load();
      }
    }
  }, [nextId, playing, trackId]);

  // ── Controls ────────────────────────────────────────────────────────────────────
  const play = useCallback(() => {
    wantPlaying.current = true;
    setPlaying(true);
    if (mode !== "live") setMode("playlist");
    if (startedAt.current === null) startedAt.current = Date.now();
    ensureGraph();
    void ctx.current?.resume();
    if (mode === "live") return;
    const d = decks.current?.[active.current];
    if (d?.trackId) {
      setDeckGain(d, 1, 0.3);
      void d.el.play().catch(() => setPlaying(false));
    } else {
      advance();
    }
  }, [advance, ensureGraph, mode, setDeckGain]);

  const pause = useCallback(() => {
    wantPlaying.current = false;
    setPlaying(false);
    const d = decks.current?.[active.current];
    if (d) {
      setDeckGain(d, 0, 0.25);
      window.setTimeout(() => {
        if (!wantPlaying.current) d.el.pause();
      }, 260);
    }
  }, [setDeckGain]);

  const toggle = useCallback(() => (playing ? pause() : play()), [pause, play, playing]);

  const next = useCallback(() => {
    if (mode === "live") return;
    if (!wantPlaying.current) {
      wantPlaying.current = true;
      setPlaying(true);
      setMode("playlist");
      if (startedAt.current === null) startedAt.current = Date.now();
    }
    advance();
  }, [advance, mode]);

  const prev = useCallback(() => {
    if (mode === "live") return;
    const h = history.current;
    // h[-1] is the current track; go to h[-2].
    if (h.length >= 2) {
      h.pop();
      const id = h.pop();
      const t = id ? trackById(id) : undefined;
      if (t) {
        wantPlaying.current = true;
        setPlaying(true);
        startTrack(t, 0.6);
        return;
      }
    }
    const d = decks.current?.[active.current];
    if (d) d.el.currentTime = 0;
  }, [mode, startTrack]);

  const setStation = useCallback(
    (id: StationId) => {
      if (id === stationRef.current) return;
      setStationId(id);
      writeLS(LS_STATION, id);
      // Bag is rebuilt by the effect; if we are playing, hop onto the new station now.
      if (wantPlaying.current && mode !== "live") {
        const list = tracksFor(id, adultRef.current);
        if (list.length) {
          const t = list[Math.floor(Math.random() * list.length)];
          startTrack(t, 1.2);
        }
      }
    },
    [mode, startTrack],
  );

  const setVolume = useCallback(
    (v: number) => {
      const c = Math.min(1, Math.max(0, v));
      volumeRef.current = c;
      setVolumeState(c);
      if (c > 0 && mutedRef.current) {
        mutedRef.current = false;
        setMuted(false);
      }
      writeLS(LS_VOLUME, String(c));
      applyVolume();
    },
    [applyVolume],
  );

  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
    applyVolume();
  }, [applyVolume]);

  const setAdultUnlocked = useCallback((on: boolean) => {
    adultRef.current = on;
    setAdult(on);
    writeLS(LS_ADULT, on ? "1" : "0");
  }, []);

  // Keep refs in step with state restored from storage.
  useEffect(() => {
    volumeRef.current = volume;
    applyVolume();
  }, [volume, applyVolume]);

  // ── Live relay plumbing ─────────────────────────────────────────────────────────
  const attachStream = useCallback(
    (stream: MediaStream) => {
      ensureGraph();
      void ctx.current?.resume();
      // Duck the decks.
      if (decks.current) {
        const d = decks.current[active.current];
        setDeckGain(d, 0, 1.5);
        window.setTimeout(() => d.el.pause(), 1600);
      }
      if (ctx.current && master.current) {
        liveSrc.current?.disconnect();
        liveSrc.current = ctx.current.createMediaStreamSource(stream);
        liveSrc.current.connect(master.current);
      }
      setMode("live");
      wantPlaying.current = true;
      setPlaying(true);
      if (startedAt.current === null) startedAt.current = Date.now();
    },
    [ensureGraph, setDeckGain],
  );

  const detachStream = useCallback(() => {
    liveSrc.current?.disconnect();
    liveSrc.current = null;
    setMode(wantPlaying.current ? "playlist" : "idle");
    if (wantPlaying.current && decks.current) {
      const d = decks.current[active.current];
      if (d.trackId) {
        setDeckGain(d, 1, 1.5);
        void d.el.play().catch(() => undefined);
      } else {
        advance();
      }
    }
  }, [advance, setDeckGain]);

  // ── Listening clock ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const id = window.setInterval(() => {
      if (startedAt.current !== null && wantPlaying.current) setListening((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // ── Media Session ───────────────────────────────────────────────────────────────
  const track = useMemo(() => (trackId ? trackById(trackId) ?? null : null), [trackId]);
  const nextTrack = useMemo(() => (nextId ? trackById(nextId) ?? null : null), [nextId]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const live = mode === "live";
    ms.metadata = new MediaMetadata({
      title: live ? `${station.name} · ON AIR` : track?.title ?? station.wordmark,
      artist: live ? "bChatX Space" : track?.artist ?? "b0ase",
      album: `bRadio · ${station.name}`,
      artwork: [{ src: `/covers/${station.id}.svg`, sizes: "1200x630", type: "image/svg+xml" }],
    });
    ms.playbackState = playing ? "playing" : "paused";
    const h = (a: MediaSessionAction, f: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(a, f);
      } catch {
        /* unsupported action */
      }
    };
    h("play", () => play());
    h("pause", () => pause());
    h("nexttrack", live ? null : () => next());
    h("previoustrack", live ? null : () => prev());
    h("stop", () => pause());
    return () => {
      h("play", null);
      h("pause", null);
      h("nexttrack", null);
      h("previoustrack", null);
      h("stop", null);
    };
  }, [track, station, playing, mode, play, pause, next, prev]);

  // ── Keyboard ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          toggle();
          break;
        case "ArrowRight":
        case "n":
        case "N":
          e.preventDefault();
          next();
          break;
        case "ArrowLeft":
        case "p":
        case "P":
          e.preventDefault();
          prev();
          break;
        case "ArrowUp":
          e.preventDefault();
          setVolume(volumeRef.current + 0.05);
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume(volumeRef.current - 0.05);
          break;
        case "m":
        case "M":
          toggleMute();
          break;
        default: {
          const n = parseInt(e.key, 10);
          if (n >= 1 && n <= STATIONS.length) {
            const s = STATIONS[n - 1];
            if (s.adult && !adultRef.current) return;
            setStation(s.id);
          }
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, next, prev, setVolume, toggleMute, setStation]);

  return {
    station,
    setStation,
    track,
    nextTrack,
    playing,
    mode,
    position,
    duration,
    volume,
    setVolume,
    muted,
    toggleMute,
    play,
    pause,
    toggle,
    next,
    prev,
    adultUnlocked,
    setAdultUnlocked,
    listening,
    analyser,
    graphReady,
    attachStream,
    detachStream,
    playlist,
  };
}
