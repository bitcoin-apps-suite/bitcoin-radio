import { NextResponse, type NextRequest } from "next/server";
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { stationById, STATIONS } from "@/lib/stations";
import { findLiveRoom, guestIdentity, LISTENER_TOKEN_TTL_SECONDS, roomEnvKey, type RoomSummary } from "@/lib/live/rooms";

export const dynamic = "force-dynamic";

/**
 * GET /api/live/<station>
 *
 *   200 { live: false }                                  nobody is on air for this brand
 *   200 { live: true, url, token, room, listeners }      join as a hidden, listen-only subscriber
 *   404                                                  unknown station / station has no room
 *   503 { live: false, reason: 'not-configured' }        LIVEKIT_* not set: the station plays its playlist
 *
 * The DJ side lives in bChatX: a host opens a Space in the brand's room and bChatX mints their
 * publish token. This route only ever mints the guest grant (no publish, no data, hidden), so a
 * leaked token lets somebody listen and nothing more. Same LiveKit server as bChatX, so the env
 * names match bit-sign's (`LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`), empty by default.
 */

const env = (k: string) => (process.env[k] ?? "").trim();
const configured = () => Boolean(env("LIVEKIT_URL") && env("LIVEKIT_API_KEY") && env("LIVEKIT_API_SECRET"));
const apiUrl = () => env("LIVEKIT_URL").replace(/^ws/, "http");

let svc: RoomServiceClient | null = null;
let roomsCache: { at: number; rooms: RoomSummary[] } | null = null;

/** One ListRooms per 10 s per instance; every listener polls this. */
async function listRooms(): Promise<RoomSummary[]> {
  if (roomsCache && Date.now() - roomsCache.at < 10_000) return roomsCache.rooms;
  if (!svc) svc = new RoomServiceClient(apiUrl(), env("LIVEKIT_API_KEY"), env("LIVEKIT_API_SECRET"));
  const rooms = (await svc.listRooms()).map((r) => ({ name: r.name, numParticipants: r.numParticipants }));
  roomsCache = { at: Date.now(), rooms };
  return rooms;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ station: string }> }) {
  const { station: id } = await params;
  if (!STATIONS.some((s) => s.id === id)) return NextResponse.json({ error: "Unknown station" }, { status: 404 });
  const station = stationById(id);
  const ticker = env(roomEnvKey(station.id)) || station.roomTicker || "";
  if (!ticker) return NextResponse.json({ error: "This station has no room" }, { status: 404 });

  if (!configured()) {
    return NextResponse.json({ live: false, reason: "not-configured" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const room = findLiveRoom(await listRooms(), ticker);
    if (!room) return NextResponse.json({ live: false }, { headers: { "Cache-Control": "no-store" } });

    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    const identity = guestIdentity(bytes);
    const at = new AccessToken(env("LIVEKIT_API_KEY"), env("LIVEKIT_API_SECRET"), {
      identity,
      name: "bRadio listener",
      ttl: LISTENER_TOKEN_TTL_SECONDS,
    });
    at.addGrant({
      roomJoin: true,
      room: room.name,
      canPublish: false,
      canSubscribe: true,
      canPublishData: false,
      // An empty list is "no sources", not "all sources" (LiveKit treats an omitted field as unrestricted).
      canPublishSources: [],
      hidden: true,
    });
    return NextResponse.json(
      { live: true, url: env("LIVEKIT_URL"), token: await at.toJwt(), room: room.name, listeners: room.numParticipants },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.warn("[api/live]", error instanceof Error ? error.message : error);
    return NextResponse.json({ live: false, reason: "sfu-unreachable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
