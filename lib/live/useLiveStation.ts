"use client";

import { useEffect, useRef, useState } from "react";
import type { StationId } from "@/lib/stations";

/**
 * The listener side of a live station. Polls /api/live/<station>; when a bChatX Space is on air
 * for the brand it joins the LiveKit room as an audio-only subscriber and hands the mixed remote
 * audio to the player (which ducks the playlist). When the room empties or drops, it detaches and
 * the playlist comes back. The broadcaster UI is bChatX's; nothing here publishes.
 */

export type LiveState =
  | { status: "off" }
  | { status: "unconfigured" }
  | { status: "connecting"; room: string }
  | { status: "on-air"; room: string; listeners: number; since: number };

const POLL_MS = 30_000;
const EMPTY_GRACE_MS = 10_000;

interface LiveReply {
  live: boolean;
  url?: string;
  token?: string;
  room?: string;
  listeners?: number;
  reason?: string;
}

export function useLiveStation(
  station: StationId,
  /** Only connect once the listener has pressed play (autoplay rules, and nobody wants a surprise). */
  armed: boolean,
  attach: (stream: MediaStream) => void,
  detach: () => void,
): LiveState {
  const [state, setState] = useState<LiveState>({ status: "off" });
  const room = useRef<import("livekit-client").Room | null>(null);
  const attached = useRef(false);
  const emptyTimer = useRef<number | null>(null);

  useEffect(() => {
    if (station === "all") {
      setState({ status: "off" });
      return;
    }
    let cancelled = false;
    let timer: number | null = null;

    const leave = async () => {
      if (emptyTimer.current) window.clearTimeout(emptyTimer.current);
      emptyTimer.current = null;
      const r = room.current;
      room.current = null;
      if (attached.current) {
        attached.current = false;
        detach();
      }
      if (r) await r.disconnect().catch(() => undefined);
      if (!cancelled) setState({ status: "off" });
    };

    const join = async (reply: Required<Pick<LiveReply, "url" | "token" | "room">> & LiveReply) => {
      const { Room, RoomEvent, Track } = await import("livekit-client");
      if (cancelled) return;
      setState({ status: "connecting", room: reply.room });
      const r = new Room({ adaptiveStream: false, dynacast: false });
      room.current = r;
      const mix = new MediaStream();
      const elements = new Set<HTMLMediaElement>();

      const refresh = () => {
        // Count publishers with live audio; a room of hidden listeners is not a show.
        let audible = 0;
        r.remoteParticipants.forEach((p) => {
          p.audioTrackPublications.forEach((pub) => {
            if (pub.track && !pub.isMuted) audible++;
          });
        });
        if (audible > 0) {
          if (emptyTimer.current) window.clearTimeout(emptyTimer.current);
          emptyTimer.current = null;
          if (!attached.current) {
            attached.current = true;
            attach(mix);
          }
          setState((s) => ({
            status: "on-air",
            room: reply.room,
            listeners: Math.max(reply.listeners ?? 0, r.remoteParticipants.size),
            since: s.status === "on-air" ? s.since : Date.now(),
          }));
        } else if (!emptyTimer.current) {
          emptyTimer.current = window.setTimeout(() => void leave(), EMPTY_GRACE_MS);
        }
      };

      r.on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind !== Track.Kind.Audio) return;
        // Safari only pumps RTP into Web Audio once the track is attached to an element.
        const el = track.attach();
        el.muted = true;
        el.setAttribute("playsinline", "");
        el.style.display = "none";
        document.body.appendChild(el);
        elements.add(el);
        if (track.mediaStreamTrack) mix.addTrack(track.mediaStreamTrack);
        refresh();
      })
        .on(RoomEvent.TrackUnsubscribed, (track) => {
          track.detach().forEach((el) => {
            el.remove();
            elements.delete(el);
          });
          if (track.mediaStreamTrack) mix.removeTrack(track.mediaStreamTrack);
          refresh();
        })
        .on(RoomEvent.TrackMuted, refresh)
        .on(RoomEvent.TrackUnmuted, refresh)
        .on(RoomEvent.ParticipantDisconnected, refresh)
        .on(RoomEvent.Disconnected, () => {
          elements.forEach((el) => el.remove());
          elements.clear();
          void leave();
        });

      try {
        await r.connect(reply.url, reply.token, { autoSubscribe: true });
        if (cancelled) {
          await r.disconnect();
          return;
        }
        refresh();
      } catch {
        room.current = null;
        if (!cancelled) setState({ status: "off" });
      }
    };

    const poll = async () => {
      if (cancelled) return;
      try {
        const res = await fetch(`/api/live/${station}`, { cache: "no-store" });
        const data = (await res.json().catch(() => ({ live: false }))) as LiveReply;
        if (cancelled) return;
        if (res.status === 503 && data.reason === "not-configured") {
          setState({ status: "unconfigured" });
        } else if (data.live && data.url && data.token && data.room) {
          if (armed && !room.current) await join({ ...data, url: data.url, token: data.token, room: data.room });
          else if (!armed) setState((s) => (s.status === "off" ? { status: "connecting", room: data.room! } : s));
        } else if (room.current) {
          // Server says over; LiveKit will also fire Disconnected shortly.
          await leave();
        } else {
          setState({ status: "off" });
        }
      } catch {
        if (!cancelled && !room.current) setState({ status: "off" });
      }
      if (!cancelled) timer = window.setTimeout(() => void poll(), POLL_MS);
    };

    void poll();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      void leave();
    };
    // attach/detach are stable callbacks from the player.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station, armed]);

  return state;
}
