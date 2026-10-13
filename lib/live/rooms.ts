/**
 * The LiveKit room convention bRadio relays, copied from bChatX (bit-sign, src/lib/space-grants.ts):
 *
 *   sfuRoomName(ticker, spaceId) = `space_${ticker.toLowerCase()}_${spaceId}`
 *
 * A Space is keyed on the SPACE, not the room: the room's ticker is stable, the space id changes
 * every time a host goes live, so ending a Space kills every token issued for it. bRadio therefore
 * cannot know the room name in advance; it lists the SFU's rooms and matches the prefix for the
 * brand's ticker. Tickers are stored upper-case with any `$` stripped (ticker-rooms.ts
 * `getRoomByTicker`), and lower-cased in the room name.
 *
 * Listener identity follows bChatX's signed-out guest: `guest:` + 12 hex, listen-only, hidden
 * (space-guest-rules.ts / space-anon-rules.ts). Hosts never see bRadio listeners in the stage list.
 *
 * Pure, so it can be reasoned about without a LiveKit server.
 */
export const SPACE_ROOM_PREFIX = "space_";
export const GUEST_PREFIX = "guest:";
/** Same TTL as bChatX's GUEST_TOKEN_TTL_SECONDS. */
export const LISTENER_TOKEN_TTL_SECONDS = 60 * 60;

/** `$NPG` / `npg` / ` NPG ` -> `NPG`. Same normalisation as bChatX. */
export function normaliseTicker(ticker: string): string {
  return (ticker || "").trim().replace(/^\$/, "").toUpperCase();
}

/** The room-name prefix every live Space of this ticker's room shares. */
export function roomPrefixFor(ticker: string): string {
  const t = normaliseTicker(ticker);
  return t ? `${SPACE_ROOM_PREFIX}${t.toLowerCase()}_` : "";
}

/** Parse `space_<ticker>_<spaceId>`; null for anything else (calls, other rooms). */
export function parseSpaceRoom(name: string): { ticker: string; spaceId: string } | null {
  if (!name.startsWith(SPACE_ROOM_PREFIX)) return null;
  const rest = name.slice(SPACE_ROOM_PREFIX.length);
  const i = rest.indexOf("_");
  if (i <= 0 || i === rest.length - 1) return null;
  return { ticker: rest.slice(0, i).toUpperCase(), spaceId: rest.slice(i + 1) };
}

export interface RoomSummary {
  name: string;
  numParticipants: number;
}

/**
 * The live room for a ticker, or null. A room with nobody in it is not live: LiveKit keeps rooms
 * around for `emptyTimeout` after the last person leaves, and bChatX's host may have dropped.
 */
export function findLiveRoom(rooms: readonly RoomSummary[], ticker: string): RoomSummary | null {
  const prefix = roomPrefixFor(ticker);
  if (!prefix) return null;
  const live = rooms.filter((r) => r.name.startsWith(prefix) && r.numParticipants > 0);
  if (!live.length) return null;
  // Should be one; if two overlap take the fuller.
  return live.sort((a, b) => b.numParticipants - a.numParticipants)[0];
}

/** `guest:` + 12 hex chars from random bytes (bChatX's guestIdentity). */
export function guestIdentity(bytes: Uint8Array): string {
  return GUEST_PREFIX + Array.from(bytes.slice(0, 6), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Server env name that overrides a station's room ticker: BRADIO_ROOM_NPGX etc. */
export function roomEnvKey(stationId: string): string {
  return `BRADIO_ROOM_${stationId.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`;
}
