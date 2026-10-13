"use client";

import { useState } from "react";
import { Check, Download, Heart, ShoppingBag, Wallet } from "lucide-react";
import { tipAddressFor, type Station } from "@/lib/stations";
import type { Track } from "@/lib/tracks";
import { useWallet } from "@/lib/wallet/WalletContext";

const TIPS = [1_000, 10_000, 100_000];
const TRACK_PRICE = 10_000;

/**
 * Tip the station / buy the track, paid with whatever BRC-100 wallet is around (bWalletX when
 * framed by it). Each brand's address comes from NEXT_PUBLIC_BRADIO_TIP_<BRAND>; empty means the
 * buttons explain themselves and do nothing. The wallet prompts; we never see a key.
 */
export default function Pay({ station, track }: { station: Station; track: Track | null }) {
  const wallet = useWallet();
  const [tip, setTip] = useState(TIPS[1]);
  const [done, setDone] = useState<{ kind: "tip" | "buy"; txid: string; track?: Track } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const address = tipAddressFor(station);
  const canPay = !!address;

  const run = async (kind: "tip" | "buy") => {
    setErr(null);
    setDone(null);
    try {
      const sats = kind === "tip" ? tip : TRACK_PRICE;
      const what = kind === "tip" ? `bRadio tip · ${station.name}` : `bRadio buy · ${track?.title ?? station.name}`;
      const txid = await wallet.pay({ to: address, satoshis: sats, description: what });
      setDone({ kind, txid, track: kind === "buy" ? track ?? undefined : undefined });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Payment failed");
    }
  };

  return (
    <section aria-label="Support the station" className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">Pay the station</p>
        <button
          type="button"
          onClick={() => (wallet.connected ? wallet.disconnect() : void wallet.connect())}
          disabled={wallet.busy}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-1 text-[11px] text-white/70 hover:bg-white/10 disabled:opacity-50"
        >
          <Wallet className="h-3.5 w-3.5" />
          {wallet.connected ? `${wallet.walletName} · ${wallet.identityKey?.slice(0, 6)}…` : wallet.busy ? "Connecting…" : "Connect wallet"}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="flex overflow-hidden rounded-lg border border-white/10 text-xs">
          {TIPS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setTip(s)}
              aria-pressed={tip === s}
              className={`px-2.5 py-1.5 font-mono ${tip === s ? "text-station-ink" : "text-white/70 hover:bg-white/10"}`}
              style={tip === s ? { background: "var(--station)" } : undefined}
            >
              {s.toLocaleString()}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => void run("tip")}
          disabled={!canPay || wallet.busy}
          title={canPay ? `Tip ${tip.toLocaleString()} sats to ${station.name}` : `No tip address set for ${station.name} (NEXT_PUBLIC_BRADIO_TIP_${station.tipKey})`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-1.5 text-sm font-medium hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Heart className="h-4 w-4" style={{ color: station.color }} /> Tip the station
        </button>
        <button
          type="button"
          onClick={() => void run("buy")}
          disabled={!canPay || !track || wallet.busy}
          title={canPay ? `Buy "${track?.title ?? ""}" for ${TRACK_PRICE.toLocaleString()} sats` : "No address set"}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-1.5 text-sm font-medium hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ShoppingBag className="h-4 w-4" style={{ color: station.color }} /> Buy the track · {TRACK_PRICE.toLocaleString()} sats
        </button>
      </div>

      {!canPay && (
        <p className="mt-2 text-[11px] text-white/40">
          {station.id === "all" ? "Pick a station to pay a brand." : `${station.name} has no tip address yet (set NEXT_PUBLIC_BRADIO_TIP_${station.tipKey}).`}
        </p>
      )}
      {(err || wallet.error) && <p className="mt-2 text-xs text-red-400">{err ?? wallet.error}</p>}
      {done && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <Check className="h-4 w-4 text-emerald-400" />
          <span className="text-white/80">{done.kind === "tip" ? "Tipped." : "Bought."}</span>
          <a href={`https://whatsonchain.com/tx/${done.txid}`} target="_blank" rel="noopener noreferrer" className="font-mono text-white/60 underline decoration-white/30 hover:text-white">
            {done.txid.slice(0, 10)}…
          </a>
          {done.track && (
            <a href={done.track.url} download className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-white/80 hover:bg-white/20">
              <Download className="h-3.5 w-3.5" /> Download {done.track.title}
            </a>
          )}
        </div>
      )}
    </section>
  );
}
