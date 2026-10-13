"use client";

import { useSyncExternalStore } from "react";

/**
 * Where is bRadio running? Inside bWalletX's bApp frame (an <iframe> in the wallet WebView), in the
 * wallet's full-screen in-app browser (UA carries `bWallet/1 YoursWalletMobile/1 ... bWalletInset/<px>`),
 * or on its own. Framed and in-app views drop the Bitcoin OS chrome: the wallet already draws its
 * own bars around the page (bwalletX docs/BAPP-FRAME.md).
 */
export interface Frame {
  /** Inside any iframe (bWalletX frame, bChatX, ...). */
  framed: boolean;
  /** Inside bWallet's full-screen in-app browser. */
  inApp: boolean;
  /** Height in CSS px of the wallet bar above the page in the in-app browser (0 otherwise). */
  inset: number;
  /** Either of the above: use the compact layout. */
  compact: boolean;
  /** Set after mount; render the standalone layout until then (SSR has no window). */
  ready: boolean;
}

const INITIAL: Frame = { framed: false, inApp: false, inset: 0, compact: false, ready: false };

export function detectFrame(): Frame {
  if (typeof window === "undefined") return INITIAL;
  let framed = false;
  try {
    framed = window.self !== window.top;
  } catch {
    framed = true; // cross-origin parent throws: definitely framed
  }
  const ua = navigator.userAgent || "";
  const inApp = /bWallet\//.test(ua) || /YoursWalletMobile\//.test(ua);
  const m = /bWalletInset\/(\d+)/.exec(ua);
  const inset = m ? parseInt(m[1], 10) : 0;
  return { framed, inApp, inset, compact: framed || inApp, ready: true };
}

// Detected once per page; the answer cannot change without a navigation.
let detected: Frame | null = null;
const snapshot = () => (detected ??= detectFrame());
const noop = () => () => {};

export function useFrame(): Frame {
  // Server snapshot is INITIAL (standalone layout); the client swaps in the real answer on hydration.
  return useSyncExternalStore(noop, snapshot, () => INITIAL);
}
