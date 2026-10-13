# bRadio — Bitcoin Radio ($bRadio)

The b0ase label on air. **Stations are brands**: each station streams that brand's own tracks from the
brand's own site, wears the brand's colour and type, and goes **ON AIR** when a host opens a Space in the
brand's bChatX room. A bApp in the Bitcoin OS suite; runs on its own at
[bitcoin-radio.vercel.app](https://bitcoin-radio.vercel.app) and inside bWalletX's bApp frame.

| Station | Brand site | Set |
|---------|-----------|-----|
| VexVoid | vexvoid.com | downbeat spy set (the Double-O tracks + more of the discography) |
| NPG | ninjapunkgirls.com | hyper Japanese glitch / arcade |
| NPG-X (18+) | npg-x.com | Tokyo gutter punk, both albums, a-sides |
| TokenBlaster Arcade | tokenblaster.lol | the fast set, 180–200 BPM |
| CherryX (18+) | cherryx.space | city: neon, rust, veins |
| KWEG | kwegwong.com | quirky |
| All | — | the whole label on shuffle |

## What it does

- **Player**: two `<audio>` decks behind Web Audio gains, 2.5 s crossfades, per-station shuffle bag (no
  repeats), keyboard (space / arrows / M / 1–7), Media Session (lock-screen controls + now playing),
  volume as a gain (works on iOS), station + volume + 18+ unlock remembered in `localStorage`.
- **Now playing**: title in the brand's face, next up, progress, a level meter fed by an `AnalyserNode`
  (every track host sends `Access-Control-Allow-Origin: *`; a CSS meter takes over if a source is tainted),
  a LIVE / ON AIR badge with the listener's own clock, and a programme (each station's show is its playlist;
  the clock features one brand per hour, tune-in is one tap, nothing switches by itself).
- **Stage**: each brand's chrome-free `/stage` page is framed when its CSP allows it. `/api/stage/<station>`
  reads the brand's headers first, because a blocked iframe looks like an empty one. Otherwise the brand's
  colour field + meter, with a note saying who is allowed to frame it.
- **Live**: listener side only. `/api/live/<station>` asks the LiveKit server for rooms named
  `space_<ticker>_<spaceId>` (bChatX's convention) with people in them and mints a hidden, listen-only
  token (`guest:<hex>`, same grant as bChatX's signed-out guest). The player joins as a subscriber, ducks
  the playlist, shows ON AIR, and returns to the playlist when the Space empties or ends. The DJ side is bChatX.
- **Pay**: tip the station / buy the track through any BRC-100 wallet (bWalletX first). Inside the
  bWalletX frame `WalletClient('auto')` talks to the wallet over XDM postMessage, so there is no login.
  Addresses come from `NEXT_PUBLIC_BRADIO_TIP_<BRAND>`; empty disables the buttons. No HandCash.

## Running

```bash
pnpm install
cp .env.example .env.local   # all optional
pnpm dev
```

`pnpm lint` and `pnpm exec tsc --noEmit` must pass.

## In bWalletX

bRadio follows `bwalletX/docs/BAPP-FRAME.md`: it sends
`Content-Security-Policy: frame-ancestors 'self' capacitor://localhost https://localhost https://bwalletx.com
https://www.bwalletx.com https://web.bwalletx.com https://bchatx.com https://www.bchatx.com`, no
`X-Frame-Options`, `viewport-fit=cover`, bottom padding from `env(safe-area-inset-bottom)`, and drops the
Bitcoin OS menu bar / taskbar / dock when framed or in the wallet's in-app browser (UA `bWallet/`).

## Stages that still refuse us

`vexvoid.com/stage` and `ninjapunkgirls.com/stage` currently send
`frame-ancestors 'self' https://www.bchatx.com https://bchatx.com`. To show them inside bRadio add
`https://bitcoin-radio.vercel.app` (and the eventual bRadio domain) to that list in each repo's
`next.config` headers. Until then the stage slot shows the brand's colour field and a link.

## Catalogue

`lib/tracks.ts` is the manifest (title, brand, duration, authored BPM where the brand publishes it, URL,
host, source). Hosts: `www.tokenblaster.lol/music` (loudness-normalised 96k AAC set),
`api.b0ase.com/npg-assets` (NPG-X CDN), `b0ase.com/music`, `www.ninjapunkgirls.com/music`, and
`public/music/` here for the eight tracks with no live URL (`public/music/CREDITS.md`).

## Licence

See `LICENSING.md`.
