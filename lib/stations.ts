/**
 * Stations are brands. Each station streams that brand's own tracks (lib/tracks.ts), wears the
 * brand's own colour and type (taken from the brand's live site, not invented), and can go ON AIR
 * when a host opens a Space in the brand's bChatX room (lib/live/rooms.ts).
 */
export type StationId = "vexvoid" | "npg" | "npgx" | "tokenblaster" | "cherryx" | "kweg" | "all";

export interface Station {
  id: StationId;
  /** Short name on the strip. */
  name: string;
  /** Wordmark text, in the brand's own face. */
  wordmark: string;
  /** One line under the wordmark. */
  tagline: string;
  /** Brand accent and the ink that reads on it. */
  color: string;
  ink: string;
  /** CSS variable holding the brand's display font (set in app/layout.tsx). */
  fontVar: string;
  /** The brand's site. */
  site: string;
  /** The brand's chrome-free visual channel, if it has one. Framed into the stage slot when its CSP lets us. */
  stage?: string;
  /** 18+ catalogue: off by default, unlocked per browser (AgeGate). */
  adult?: boolean;
  /**
   * The brand's bChatX room ticker. A live Space in that room is what this station relays
   * (LiveKit room `space_<ticker>_<spaceId>`, see lib/live/rooms.ts). Override per deployment
   * with BRADIO_ROOM_<ID> (server only).
   */
  roomTicker?: string;
  /** Env key (NEXT_PUBLIC_BRADIO_TIP_<BRAND>) that holds the brand's tip address. */
  tipKey: string;
}

export const STATIONS: Station[] = [
  {
    id: "vexvoid",
    name: "VexVoid",
    wordmark: "VEX VOID",
    tagline: "Downbeat spy set. Echoes, blades, smoke.",
    color: "#f2f2f2",
    ink: "#000000",
    fontVar: "var(--font-vexvoid)",
    site: "https://www.vexvoid.com",
    stage: "https://www.vexvoid.com/stage",
    roomTicker: "VEX",
    tipKey: "VEXVOID",
  },
  {
    id: "npg",
    name: "NPG",
    wordmark: "NINJA PUNK GIRLS",
    tagline: "Hyper Japanese glitch. Arcade pink.",
    color: "#ec4899",
    ink: "#000000",
    fontVar: "var(--font-npg)",
    site: "https://www.ninjapunkgirls.com",
    stage: "https://www.ninjapunkgirls.com/stage",
    roomTicker: "NPG",
    tipKey: "NPG",
  },
  {
    id: "npgx",
    name: "NPG-X",
    wordmark: "NPG-X",
    tagline: "Tokyo gutter punk. 18+.",
    color: "#ff0040",
    ink: "#ffffff",
    fontVar: "var(--font-npgx)",
    site: "https://www.npg-x.com",
    adult: true,
    roomTicker: "NPGX",
    tipKey: "NPGX",
  },
  {
    id: "tokenblaster",
    name: "Arcade",
    wordmark: "TOKENBLASTER ARCADE",
    tagline: "The fast set. 180 to 196 BPM.",
    color: "#ff3b30",
    ink: "#ffffff",
    fontVar: "var(--font-tokenblaster)",
    site: "https://www.tokenblaster.lol",
    roomTicker: "TOKENBLASTER",
    tipKey: "TOKENBLASTER",
  },
  {
    id: "cherryx",
    name: "CherryX",
    wordmark: "CherryX",
    tagline: "City. Neon, rust, veins of Tokyo.",
    color: "#f472b6",
    ink: "#000000",
    fontVar: "var(--font-geist)",
    site: "https://www.cherryx.space",
    adult: true,
    roomTicker: "CHERRY",
    tipKey: "CHERRYX",
  },
  {
    id: "kweg",
    name: "KWEG",
    wordmark: "KWEGWONG",
    tagline: "Quirky. Unicorns and graffiti.",
    color: "#ffcf00",
    ink: "#000000",
    fontVar: "var(--font-kweg)",
    site: "https://www.kwegwong.com",
    roomTicker: "KWEG",
    tipKey: "KWEG",
  },
  {
    id: "all",
    name: "All",
    wordmark: "bRADIO",
    tagline: "The whole label on shuffle.",
    color: "#f7931a",
    ink: "#000000",
    fontVar: "var(--font-geist)",
    site: "https://b0ase.com",
    tipKey: "ALL",
  },
];

export const DEFAULT_STATION: StationId = "all";

export function stationById(id: string | null | undefined): Station {
  return STATIONS.find((s) => s.id === id) ?? STATIONS.find((s) => s.id === DEFAULT_STATION)!;
}

/** Stations with their own catalogue (not the "All" shuffle). */
export const BRAND_STATIONS = STATIONS.filter((s) => s.id !== "all");

/**
 * Tip / buy destinations per brand. Statically referenced so Next inlines them; empty by default.
 * NEVER a real address in code: set in .env.local / Vercel.
 */
export const TIP_ADDRESSES: Record<string, string> = {
  VEXVOID: process.env.NEXT_PUBLIC_BRADIO_TIP_VEXVOID ?? "",
  NPG: process.env.NEXT_PUBLIC_BRADIO_TIP_NPG ?? "",
  NPGX: process.env.NEXT_PUBLIC_BRADIO_TIP_NPGX ?? "",
  TOKENBLASTER: process.env.NEXT_PUBLIC_BRADIO_TIP_TOKENBLASTER ?? "",
  CHERRYX: process.env.NEXT_PUBLIC_BRADIO_TIP_CHERRYX ?? "",
  KWEG: process.env.NEXT_PUBLIC_BRADIO_TIP_KWEG ?? "",
  ALL: process.env.NEXT_PUBLIC_BRADIO_TIP_ALL ?? "",
};

export function tipAddressFor(station: Station): string {
  return TIP_ADDRESSES[station.tipKey] ?? "";
}
