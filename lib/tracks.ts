import type { StationId } from "./stations";

/**
 * The track manifest. Every track is the owner's own work, served from a b0ase site that sends
 * `Access-Control-Allow-Origin: *` (needed so the Web Audio meter can read it), or from our own
 * public/music copy when no live URL exists (public/music/CREDITS.md).
 *
 * Checked with curl on 2026-10-13:
 *   www.tokenblaster.lol/music/...        206 audio/mp4, ACAO *   (the loudness-normalised 96k set)
 *   api.b0ase.com/npg-assets/music/...    206 audio/mpeg, ACAO *  (NPG-X albums CDN, as npg-x.com itself uses)
 *   b0ase.com/music/...                   206 audio/mpeg, ACAO *
 *   www.ninjapunkgirls.com/music/...      206 audio/mpeg, ACAO *
 *   b0ase.com/_archive/... (VexVoid)      404  -> copied
 *   www.cherryx.space/music/*.wav         text/html (not served) -> transcoded + copied
 *   www.npg-x.com/music/...               text/html (site serves the CDN, not /public)
 */
export interface Track {
  id: string;
  title: string;
  /** Artist / brand credit as shown. */
  artist: string;
  /** Home station. */
  station: Exclude<StationId, "all">;
  /** Extra stations that also play it (TokenBlaster Arcade is a cross-brand set). */
  also?: Exclude<StationId, "all">[];
  url: string;
  /** Seconds, from ffprobe. */
  duration: number;
  /** Authored BPM only (NPG-X album data). Estimates were dropped as unreliable. */
  bpm?: number;
  /** Where the file lives. */
  host: "tokenblaster.lol" | "api.b0ase.com" | "b0ase.com" | "ninjapunkgirls.com" | "bradio";
  /** Source file on the brand's site/repo, for the credits. */
  source: string;
  /** 18+ catalogue. */
  adult?: boolean;
}

const TB = "https://www.tokenblaster.lol/music";
const NPGX_CDN = "https://api.b0ase.com/npg-assets/music/albums";
const B0ASE = "https://b0ase.com/music";
const NPG = "https://www.ninjapunkgirls.com/music";

const npgx = (
  album: "tokyo-gutter-punk" | "neon-blood-riot",
  num: number,
  title: string,
  duration: number,
  bpm: number,
): Track => {
  const nn = String(num).padStart(2, "0");
  return {
    id: `npgx-${album}-${nn}`,
    title,
    artist: "NPGX",
    station: "npgx",
    url: `${NPGX_CDN}/${album}/${nn}-a.mp3`,
    duration,
    bpm,
    host: "api.b0ase.com",
    source: `npgx/public/music/albums/${album}/${nn}-a.mp3`,
    adult: true,
  };
};

export const TRACKS: Track[] = [
  // ── VexVoid: the Double-O set (normalised copies on tokenblaster.lol) ─────────────────
  { id: "vex-hidden-blade", title: "Echoes of the Hidden Blade", artist: "VexVoid", station: "vexvoid", url: `${TB}/doubleo/hidden-blade.m4a`, duration: 240.0, host: "tokenblaster.lol", source: "b0ase.com/_archive/folders/VexVoid-Discography/Echoes of the Hidden Blade.mp3" },
  { id: "vex-silent-blade", title: "Echoes of the Silent Blade", artist: "VexVoid", station: "vexvoid", url: `${TB}/doubleo/silent-blade.m4a`, duration: 191.7, host: "tokenblaster.lol", source: "b0ase.com/_archive/folders/VexVoid-Discography/Echoes of the Silent Blade.mp3" },
  { id: "vex-shadows-smoke", title: "Shadows in the Smoke", artist: "VexVoid", station: "vexvoid", url: `${TB}/doubleo/shadows-in-the-smoke.m4a`, duration: 178.7, host: "tokenblaster.lol", source: "b0ase.com/_archive/folders/VexVoid-Discography/Shadows in the Smoke.mp3" },
  { id: "vex-four-ton", title: "Four Ton Shadow", artist: "VexVoid", station: "vexvoid", url: `${TB}/doubleo/four-ton-shadow.m4a`, duration: 144.9, host: "tokenblaster.lol", source: "b0ase.com/_archive/folders/VexVoid-Discography/Four Ton Shadow.mp3" },
  { id: "vex-ghost-echoes", title: "Ghost in the Echoes", artist: "VexVoid", station: "vexvoid", url: `${TB}/doubleo/ghost-in-the-echoes.m4a`, duration: 240.0, host: "tokenblaster.lol", source: "b0ase.com/_archive/folders/VexVoid-Discography/Ghost in the Echoes.mp3" },
  { id: "vex-shadow-steps", title: "Shadow Steps", artist: "VexVoid", station: "vexvoid", url: `${TB}/doubleo/shadow-steps.m4a`, duration: 143.1, host: "tokenblaster.lol", source: "b0ase.com/_archive/folders/VexVoid-Discography/Shadow Steps.mp3" },
  // ── VexVoid: more of the discography (no live URL anywhere; transcoded copies in public/music) ──
  { id: "vex-echoes-mist", title: "Echoes in the Mist", artist: "VexVoid", station: "vexvoid", url: "/music/vexvoid/echoes-in-the-mist.m4a", duration: 197.3, host: "bradio", source: "b0ase.com/_archive/folders/VexVoid-Discography/Echoes in the Mist.mp3" },
  { id: "vex-echoes-void", title: "Echoes of the Void", artist: "VexVoid", station: "vexvoid", url: "/music/vexvoid/echoes-of-the-void.m4a", duration: 160.0, host: "bradio", source: "b0ase.com/_archive/folders/VexVoid-Discography/Echoes of the Void.mp3" },
  { id: "vex-midnight-reverie", title: "Midnight Reverie", artist: "VexVoid", station: "vexvoid", url: "/music/vexvoid/midnight-reverie.m4a", duration: 231.7, host: "bradio", source: "b0ase.com/_archive/folders/VexVoid-Discography/Midnight Reverie.mp3" },
  { id: "vex-insect-groove", title: "Insect Groove", artist: "VexVoid", station: "vexvoid", url: "/music/vexvoid/insect-groove.m4a", duration: 240.0, host: "bradio", source: "b0ase.com/_archive/folders/VexVoid-Discography/Insect Groove.mp3" },
  { id: "vex-phantom-echoes", title: "Phantom Echoes", artist: "VexVoid", station: "vexvoid", url: "/music/vexvoid/phantom-echoes.m4a", duration: 165.2, host: "bradio", source: "b0ase.com/_archive/folders/VexVoid-Discography/Phantom Echoes.mp3" },
  { id: "vex-shadowed-depths", title: "Shadowed Depths", artist: "VexVoid", station: "vexvoid", url: "/music/vexvoid/shadowed-depths.m4a", duration: 179.1, host: "bradio", source: "b0ase.com/_archive/folders/VexVoid-Discography/Shadowed Depths.mp3" },

  // ── NPG: Ninja Punk Girls ─────────────────────────────────────────────────────────────
  { id: "npg-pixel-dreams", title: "Pixel Dreams", artist: "Ninja Punk Girls", station: "npg", url: `${TB}/arcade/pixel-dreams.m4a`, duration: 248.0, host: "tokenblaster.lol", source: "ninja-punk-girls-com/public/Pixel Dreams.mp3 (the site serves /Pixel Dreams.mp3 as HTML)" },
  { id: "npg-unicorn", title: "Unicorn Dreamscape", artist: "Ninja Punk Girls", station: "npg", also: ["kweg"], url: `${NPG}/Unicorn%20Dreamscape.mp3`, duration: 160.0, host: "ninjapunkgirls.com", source: "ninja-punk-girls-com/public/music/Unicorn Dreamscape.mp3" },
  { id: "npg-pxel-optik", title: "P_XEL Øptik V.2", artist: "b0ase", station: "npg", also: ["tokenblaster"], url: `${TB}/arcade/pxel-optik.m4a`, duration: 222.6, host: "tokenblaster.lol", source: "b0ase.com/public/music/P_XEL _Øptik_ V.2.mp3" },

  // ── NPG-X: both albums, a-sides, 18+ (CDN the brand's own site streams from) ──────────
  npgx("tokyo-gutter-punk", 1, "Tokyo Gutter Queen", 192.4, 180),
  npgx("tokyo-gutter-punk", 2, "Blade Girl", 205.1, 170),
  npgx("tokyo-gutter-punk", 3, "Shibuya Mosh Pit", 134.8, 190),
  npgx("tokyo-gutter-punk", 4, "Black Rose", 280.9, 140),
  npgx("tokyo-gutter-punk", 5, "Kabukicho Wolf", 143.4, 175),
  npgx("tokyo-gutter-punk", 6, "Razor Kisses", 188.0, 160),
  npgx("tokyo-gutter-punk", 8, "Harajuku Chainsaw", 121.0, 200),
  npgx("tokyo-gutter-punk", 9, "Underground Empress", 164.6, 165),
  npgx("tokyo-gutter-punk", 11, "Tokaido Reload", 210.3, 175),
  npgx("neon-blood-riot", 1, "Neon Blood Riot", 136.9, 175),
  npgx("neon-blood-riot", 2, "Chrome Fist", 177.0, 140),
  npgx("neon-blood-riot", 3, "Roppongi Warzone", 31.4, 170),
  npgx("neon-blood-riot", 4, "Electric Geisha", 28.8, 130),
  npgx("neon-blood-riot", 5, "Concrete Sakura", 54.9, 165),
  npgx("neon-blood-riot", 6, "Molotov Kiss", 110.0, 190),
  npgx("neon-blood-riot", 7, "Shinobi Girls", 200.0, 200),
  npgx("neon-blood-riot", 8, "Akihabara Fury", 144.2, 180),
  npgx("neon-blood-riot", 9, "Dead Idols", 64.9, 110),
  npgx("neon-blood-riot", 10, "Gasoline Heart", 154.4, 170),
  npgx("neon-blood-riot", 11, "Last Train to Nowhere", 58.6, 90),

  // ── TokenBlaster Arcade: the fast set, all-ages normalised copies of NPG-X cuts ───────
  { id: "tb-harajuku", title: "Harajuku Chainsaw", artist: "NPGX", station: "tokenblaster", url: `${TB}/arena/harajuku-chainsaw.m4a`, duration: 120.3, bpm: 200, host: "tokenblaster.lol", source: "npgx/public/music/albums/tokyo-gutter-punk/08-a.mp3" },
  { id: "tb-akihabara", title: "Akihabara Fury", artist: "NPGX", station: "tokenblaster", url: `${TB}/arena/akihabara-fury.m4a`, duration: 144.2, bpm: 180, host: "tokenblaster.lol", source: "npgx/public/music/albums/neon-blood-riot/08-a.mp3" },
  { id: "tb-shibuya", title: "Shibuya Mosh Pit", artist: "NPGX", station: "tokenblaster", url: `${TB}/arena/shibuya-mosh-pit.m4a`, duration: 133.9, bpm: 190, host: "tokenblaster.lol", source: "npgx/public/music/albums/tokyo-gutter-punk/03-a.mp3" },
  { id: "tb-chrome-fist", title: "Chrome Fist", artist: "NPGX", station: "tokenblaster", url: `${TB}/arena/chrome-fist.m4a`, duration: 177.0, bpm: 140, host: "tokenblaster.lol", source: "npgx/public/music/albums/neon-blood-riot/02-a.mp3" },
  { id: "tb-tokaido", title: "Tokaido Reload", artist: "NPGX", station: "tokenblaster", also: ["cherryx"], url: `${TB}/city/tokaido-reload.m4a`, duration: 210.2, bpm: 175, host: "tokenblaster.lol", source: "npgx/public/music/albums/tokyo-gutter-punk/11-a.mp3" },

  // ── CherryX: the city set ────────────────────────────────────────────────────────────
  { id: "cx-kintsugi-breaks", title: "Kintsugi Breaks", artist: "CherryX", station: "cherryx", also: ["tokenblaster"], url: `${TB}/arcade/kintsugi-breaks.m4a`, duration: 134.1, host: "tokenblaster.lol", source: "cherry-xxx/public/music/Kintsugi Breaks.wav" },
  { id: "cx-shattered-freq", title: "Shattered Frequencies", artist: "CherryX", station: "cherryx", also: ["tokenblaster"], url: `${TB}/arcade/shattered-frequencies.m4a`, duration: 128.0, host: "tokenblaster.lol", source: "cherry-xxx/public/music/Shattered Frequencies.wav" },
  { id: "cx-veins", title: "Toshi no Jōmyaku (Veins of the City)", artist: "CherryX", station: "cherryx", also: ["tokenblaster"], url: `${TB}/city/veins-of-the-city.m4a`, duration: 130.8, host: "tokenblaster.lol", source: "cherry-xxx/public/music/都市の静脈 (Veins of the City).wav" },
  { id: "cx-neon-rust", title: "Neon Rust", artist: "CherryX", station: "cherryx", also: ["tokenblaster"], url: `${TB}/city/neon-rust.m4a`, duration: 114.4, host: "tokenblaster.lol", source: "cherry-xxx/public/music/Neon Rust.wav" },
  { id: "cx-kojo", title: "Kōjō no Yami (Factory Darkness)", artist: "CherryX", station: "cherryx", url: "/music/cherryx/kojo-no-yami.m4a", duration: 112.4, host: "bradio", source: "cherry-xxx/public/music/Kōjō no Yami (Factory Darkness).wav (transcoded)" },
  { id: "cx-broken-machine", title: "Broken Machine Dreams", artist: "CherryX", station: "cherryx", url: "/music/cherryx/broken-machine-dreams.m4a", duration: 153.8, host: "bradio", source: "cherry-xxx/public/music/Broken Machine Dreams.wav (transcoded)" },
  { id: "cx-cherry-graffiti", title: "Cherry Graffiti", artist: "CherryX", station: "cherryx", url: `${B0ASE}/Cherry%20Graffiti.mp3`, duration: 180.0, host: "b0ase.com", source: "cherry-xxx/public/music/Cherry Graffiti.mp3 (same file live on b0ase.com)" },
  { id: "cx-digital-ghosts", title: "Digital Ghosts", artist: "CherryX", station: "cherryx", url: `${B0ASE}/Digital%20Ghosts.mp3`, duration: 228.6, host: "b0ase.com", source: "cherry-xxx/public/music/Digital Ghosts.mp3 (same file live on b0ase.com)" },
  { id: "cx-midnight-murals", title: "Midnight Murals", artist: "CherryX", station: "cherryx", url: `${B0ASE}/Midnight%20Murals.mp3`, duration: 197.4, host: "b0ase.com", source: "cherry-xxx/public/music/Midnight Murals.mp3 (same file live on b0ase.com)" },
  { id: "cx-static-dreams", title: "Static Dreams", artist: "CherryX", station: "cherryx", url: `${B0ASE}/Static%20Dreams.mp3`, duration: 183.8, host: "b0ase.com", source: "cherry-xxx/public/music/Static Dreams.mp3 (same file live on b0ase.com)" },

  // ── KWEG: the quirky set ─────────────────────────────────────────────────────────────
  { id: "kweg-graffiti-symphony", title: "Midnight Graffiti Symphony", artist: "b0ase", station: "kweg", url: `${TB}/kweg/midnight-graffiti-symphony.m4a`, duration: 182.6, host: "tokenblaster.lol", source: "b0ase.com/public/music/Midnight Graffiti Symphony.mp3" },
  { id: "kweg-echo-chamber", title: "Echo Chamber", artist: "b0ase", station: "kweg", url: `${TB}/kweg/echo-chamber.m4a`, duration: 144.9, host: "tokenblaster.lol", source: "b0ase.com/public/music/Echo Chamber.mp3" },
  { id: "kweg-glitch-wind", title: "Glitch in the Wind", artist: "b0ase", station: "kweg", url: `${B0ASE}/Glitch%20in%20the%20Wind.mp3`, duration: 193.0, host: "b0ase.com", source: "b0ase.com/public/music/Glitch in the Wind.mp3" },
  { id: "kweg-static-reverie", title: "Static Reverie", artist: "b0ase", station: "kweg", url: `${B0ASE}/Static%20Reverie.mp3`, duration: 175.5, host: "b0ase.com", source: "b0ase.com/public/music/Static Reverie.mp3" },
];

/** A station's playlist. "all" is every track; adult tracks only when unlocked. */
export function tracksFor(station: StationId, adultUnlocked: boolean): Track[] {
  const list =
    station === "all"
      ? TRACKS
      : TRACKS.filter((t) => t.station === station || t.also?.includes(station));
  return adultUnlocked ? list : list.filter((t) => !t.adult);
}

export function trackById(id: string | null | undefined): Track | undefined {
  return TRACKS.find((t) => t.id === id);
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}
