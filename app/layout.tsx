import type { Metadata, Viewport } from "next";
import {
  Audiowide,
  Barlow_Condensed,
  Bebas_Neue,
  Geist,
  Geist_Mono,
  IBM_Plex_Mono,
  Orbitron,
} from "next/font/google";
import "./globals.css";

// Base UI type.
const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });

// One display face per brand, taken from each brand's own site (see lib/stations.ts).
const plexMono = IBM_Plex_Mono({ variable: "--font-vexvoid", subsets: ["latin"], weight: ["400", "600"], display: "swap" });
const audiowide = Audiowide({ variable: "--font-npg", subsets: ["latin"], weight: "400", display: "swap" });
const bebas = Bebas_Neue({ variable: "--font-npgx", subsets: ["latin"], weight: "400", display: "swap" });
const barlow = Barlow_Condensed({ variable: "--font-tokenblaster", subsets: ["latin"], weight: ["600", "800"], display: "swap" });
const orbitron = Orbitron({ variable: "--font-kweg", subsets: ["latin"], weight: ["500", "800"], display: "swap" });

const SITE = "https://bitcoin-radio.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "bRadio",
  description:
    "Bitcoin Radio: the b0ase label on air. Stations are brands: VexVoid, Ninja Punk Girls, NPG-X, TokenBlaster Arcade, CherryX and KWEG, each streaming its own tracks. Tip a station or buy the track with any BRC-100 wallet.",
  applicationName: "bRadio",
  icons: { icon: "/favicon.ico" },
  openGraph: {
    title: "bRadio",
    description: "The b0ase label on air. Stations are brands.",
    url: SITE,
    siteName: "bRadio",
    type: "website",
    images: [{ url: "/covers/all.svg", width: 1200, height: 630, alt: "bRadio" }],
  },
  twitter: { card: "summary_large_image", title: "bRadio", description: "The b0ase label on air. Stations are brands." },
};

// viewport-fit=cover: inside bWallet's in-app browser the page runs under the home indicator (BAPP-FRAME.md).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="bg-black">
      <body
        className={`${geist.variable} ${geistMono.variable} ${plexMono.variable} ${audiowide.variable} ${bebas.variable} ${barlow.variable} ${orbitron.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
