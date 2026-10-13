import type { NextConfig } from "next";

/**
 * bRadio runs in three places: on its own, inside bWalletX's bApp frame (docs/BAPP-FRAME.md in the
 * bwalletX repo: the wallet WebView is `capacitor://localhost` on iOS and `https://localhost` on Android;
 * the web wallet is bwalletx.com / web.bwalletx.com), and later inside bChatX. Anything else may not frame it.
 * No X-Frame-Options: the wallet probes the headers before opening and treats XFO as a refusal.
 */
const FRAME_ANCESTORS = [
  "'self'",
  "capacitor://localhost",
  "https://localhost",
  "https://bwalletx.com",
  "https://www.bwalletx.com",
  "https://web.bwalletx.com",
  "https://bchatx.com",
  "https://www.bchatx.com",
  ...(process.env.NODE_ENV === "development" ? ["http://localhost:*"] : []),
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: `frame-ancestors ${FRAME_ANCESTORS.join(" ")}` },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        // Our own copies of brand tracks: long cache, CORS so Web Audio can analyse them from any origin.
        source: "/music/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, s-maxage=604800, immutable" },
          { key: "Access-Control-Allow-Origin", value: "*" },
        ],
      },
    ];
  },
};

export default nextConfig;
