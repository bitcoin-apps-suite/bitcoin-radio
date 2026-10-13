import { NextResponse, type NextRequest } from "next/server";
import { stationById, STATIONS } from "@/lib/stations";

export const dynamic = "force-dynamic";

/**
 * GET /api/stage/<station>  ->  { framable, reason, ancestors }
 *
 * Can bRadio put this brand's /stage page in an <iframe>? A CSP frame-ancestors refusal is
 * invisible from inside the page (the iframe just shows nothing), so we read the brand's headers
 * server-side and decide up front. Today both stages allow only bchatx.com; see the README for
 * the one-line change each brand repo needs.
 */

interface Probe {
  framable: boolean;
  reason: "allowed" | "frame-ancestors" | "x-frame-options" | "no-stage" | "unreachable";
  ancestors?: string[];
}

const cache = new Map<string, { at: number; probe: Probe }>();
const TTL = 5 * 60_000;

function decide(csp: string | null, xfo: string | null, origin: string): Probe {
  if (csp) {
    const m = /frame-ancestors\s+([^;]+)/i.exec(csp);
    if (m) {
      const ancestors = m[1].trim().split(/\s+/);
      const ok = ancestors.some((a) => {
        const v = a.replace(/^'|'$/g, "");
        if (v === "*" ) return true;
        if (v === "self" || v === "none") return false;
        if (v.includes("*")) {
          const re = new RegExp("^" + v.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*") + "$", "i");
          return re.test(origin) || re.test(origin.replace(/^https?:\/\//, ""));
        }
        return v.toLowerCase() === origin.toLowerCase() || v.toLowerCase() === origin.replace(/^https?:\/\//, "").toLowerCase();
      });
      return { framable: ok, reason: ok ? "allowed" : "frame-ancestors", ancestors };
    }
  }
  if (xfo && /deny|sameorigin/i.test(xfo)) return { framable: false, reason: "x-frame-options" };
  return { framable: true, reason: "allowed" };
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ station: string }> }) {
  const { station: id } = await params;
  if (!STATIONS.some((s) => s.id === id)) return NextResponse.json({ error: "Unknown station" }, { status: 404 });
  const station = stationById(id);
  if (!station.stage) return NextResponse.json({ framable: false, reason: "no-stage" } satisfies Probe);

  // Who we are, as the brand's CSP would see it (Vercel sits behind a proxy).
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  const proto = req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  const origin = `${proto}://${host}`;

  const key = `${station.id}|${origin}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return NextResponse.json(hit.probe);

  let probe: Probe;
  try {
    let res = await fetch(station.stage, { method: "HEAD", redirect: "follow", cache: "no-store" });
    if (!res.ok || !(res.headers.get("content-security-policy") || res.headers.get("x-frame-options"))) {
      res = await fetch(station.stage, { method: "GET", redirect: "follow", cache: "no-store", headers: { range: "bytes=0-0" } });
    }
    probe = decide(res.headers.get("content-security-policy"), res.headers.get("x-frame-options"), origin);
  } catch {
    probe = { framable: false, reason: "unreachable" };
  }
  cache.set(key, { at: Date.now(), probe });
  return NextResponse.json(probe, { headers: { "Cache-Control": "public, max-age=300" } });
}
