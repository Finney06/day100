// GET /api/stats/<g1 address | username | @username>
//
// Streams newline-delimited JSON, so the loading screen can show real progress:
//   {"type":"resolved","address":"g1…","name":"nym-alice123"|null}
//   {"type":"name","name":"nym-alice123"}                 (when the name arrives later)
//   {"type":"progress","read":1200000,"total":4100000}   (repeated)
//   {"type":"stats","stats":{…}}                          (last line on success)
//   {"type":"error","code":"unknown"|"chain","message":"…"}
import { statsFor } from "@/lib/chain/cache";
import { lookupAddress, lookupName, parseUsername } from "@/lib/chain/names";
import { isAddress } from "@/lib/gnoland";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UNKNOWN = "That isn't a g1 address or a registered gno.land username.";
const CHAIN_DOWN = "gno.land's public data service didn't answer in time. Please try again in a minute.";

export async function GET(_req: Request, ctx: RouteContext<"/api/stats/[who]">) {
  const who = decodeURIComponent((await ctx.params).who).trim().toLowerCase();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const send = (line: object) => {
        if (open) controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
      };
      try {
        let address: string | null;
        let name: Promise<string | null>;
        if (isAddress(who)) {
          // Start reading at once; the username is only for display, so it can arrive later.
          address = who;
          send({ type: "resolved", address, name: null });
          name = lookupName(address).then((n) => {
            if (n) send({ type: "name", name: n });
            return n;
          });
        } else {
          const username = parseUsername(who);
          address = username ? await lookupAddress(username) : null;
          if (address) send({ type: "resolved", address, name: username });
          name = Promise.resolve(username);
        }

        if (!address) {
          send({ type: "error", code: "unknown", message: UNKNOWN });
        } else {
          const stats = await statsFor(address, (p) => send({ type: "progress", ...p }));
          // Don't hold a finished card for a slow name lookup: wait two seconds at most.
          const late = new Promise<null>((r) => setTimeout(() => r(null), 2_000));
          // The registry's answer wins; when it's silent, the name the address registered itself.
          send({ type: "stats", stats: { ...stats, name: (await Promise.race([name, late])) ?? stats.name ?? null } });
        }
      } catch {
        send({ type: "error", code: "chain", message: CHAIN_DOWN });
      } finally {
        open = false;
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
      "x-accel-buffering": "no",
    },
  });
}
