"use client";

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { P2PKH, WalletClient, type WalletInterface } from "@bsv/sdk";

/**
 * bRadio's ONE wallet connection: BRC-100, bWalletX first, any BRC-100 wallet that answers.
 * No login, no server session, no vendor SDK. Inside bWalletX's bApp frame the page gets no
 * injected provider; `WalletClient('auto')` falls back to the XDM postMessage substrate on its own
 * (bwalletX docs/BAPP-FRAME.md), so the same code works framed, in the extension, and on desktop.
 * The wallet shows its own permission prompt for every payment; we never hold a key.
 */

type Announce = { info: { rdns: string; name: string }; wallet: WalletInterface };

function announced(ms: number): Promise<Announce[]> {
  return new Promise((done) => {
    const found = new Map<string, Announce>();
    const on = (e: Event) => {
      const d = (e as CustomEvent<Announce>).detail;
      if (d?.info?.rdns && d.wallet) found.set(d.info.rdns, d);
    };
    window.addEventListener("brc100:announceWallet", on);
    window.dispatchEvent(new Event("brc100:requestWallet"));
    setTimeout(() => {
      window.removeEventListener("brc100:announceWallet", on);
      done([...found.values()]);
    }, ms);
  });
}

const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);

export interface WalletEntry {
  id: string;
  name: string;
  wallet: WalletInterface;
}

/** Announced wallets (bWalletX...), window.CWI, then WalletClient('auto') for a host frame or desktop wallet. */
export async function discoverWallets(): Promise<WalletEntry[]> {
  const list: WalletEntry[] = (await announced(400)).map((a) => ({ id: a.info.rdns, name: a.info.name, wallet: a.wallet }));
  const cwi = (window as { CWI?: WalletInterface }).CWI;
  if (cwi && !list.some((w) => w.wallet === cwi)) {
    let name = "Browser wallet";
    try {
      const v = (await withTimeout(cwi.getVersion({}), 1500)).version;
      if (/bwallet/i.test(v)) name = "bWalletX";
    } catch {
      /* locked: keep the generic name */
    }
    list.push({ id: "window.CWI", name, wallet: cwi });
  }
  if (!list.length) {
    try {
      const auto = new WalletClient("auto", window.location.host);
      await withTimeout(auto.getVersion({}), 2500);
      const framed = window.parent !== window;
      list.push({ id: "auto", name: framed ? "bWallet (frame)" : "BRC-100 wallet", wallet: auto });
    } catch {
      /* nothing reachable */
    }
  }
  return list;
}

const isBWalletX = (w: WalletEntry) => /bwallet/i.test(w.id) || /bwallet/i.test(w.name);
const pick = (list: WalletEntry[]) => list.find(isBWalletX) ?? list[0] ?? null;

export interface PayArgs {
  /** A BSV address (P2PKH). */
  to: string;
  satoshis: number;
  /** Shown in the wallet's prompt and kept in its history. */
  description: string;
}

interface WalletContextType {
  connected: boolean;
  walletName: string | null;
  identityKey: string | null;
  busy: boolean;
  error: string | null;
  /** Find and connect a BRC-100 wallet. False when none answers. */
  connect: () => Promise<boolean>;
  disconnect: () => void;
  /** Pay `satoshis` to a P2PKH address. Resolves to the txid. Connects first if needed. */
  pay: (args: PayArgs) => Promise<string>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const useWallet = () => {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within a WalletProvider");
  return ctx;
};

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const live = useRef<WalletInterface | null>(null);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [identityKey, setIdentityKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const w = pick(await discoverWallets());
      if (!w) {
        setError("No BRC-100 wallet found. Open bRadio inside bWalletX, or install the bWalletX extension.");
        return false;
      }
      const { publicKey } = await w.wallet.getPublicKey({ identityKey: true });
      live.current = w.wallet;
      setWalletName(w.name);
      setIdentityKey(publicKey);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Wallet connection failed");
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    live.current = null;
    setWalletName(null);
    setIdentityKey(null);
  }, []);

  const pay = useCallback(
    async ({ to, satoshis, description }: PayArgs) => {
      if (!to) throw new Error("This station has no tip address yet.");
      if (!Number.isInteger(satoshis) || satoshis <= 0) throw new Error("Amount must be whole satoshis.");
      if (!live.current && !(await connect())) throw new Error("No wallet connected.");
      const wallet = live.current!;
      setBusy(true);
      setError(null);
      try {
        const lockingScript = new P2PKH().lock(to).toHex();
        const res = await wallet.createAction({
          description: description.slice(0, 50),
          outputs: [{ lockingScript, satoshis, outputDescription: description.slice(0, 50) }],
          options: { randomizeOutputs: false },
        });
        if (!res.txid) throw new Error("The wallet did not return a transaction.");
        return res.txid;
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Payment failed";
        setError(msg);
        throw new Error(msg);
      } finally {
        setBusy(false);
      }
    },
    [connect],
  );

  const value = useMemo<WalletContextType>(
    () => ({ connected: !!identityKey, walletName, identityKey, busy, error, connect, disconnect, pay }),
    [identityKey, walletName, busy, error, connect, disconnect, pay],
  );
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}
