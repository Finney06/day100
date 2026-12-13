// GET /deploy/status?network=onyx|mainnet&path=gno.land/...[&creator=g1...] -> { exists, files }
// GET /deploy/status?network=onyx|mainnet&name=nym-...[&creator=g1...]      -> { owner } (an address, or null)
// Local tool only: tells the deploy page what is already on the chain. The RPC answers
// first; when it's overloaded (timeouts, or a node that's behind), the indexer is asked
// what `creator` did.
import { deployedFiles, packageFiles } from "@/lib/chain/indexer";
import { addressOfNameOn, registeredBy } from "@/lib/chain/names";
import { isAddress, USERNAME_RE, type Network } from "@/lib/gnoland";

export const dynamic = "force-dynamic";

const PATH_RE = /^gno\.land\/[pr]\/[a-z0-9][a-z0-9_-]*(\/[a-z0-9_][a-z0-9_-]*)+$/;
const NO_ANSWER = { error: "The network didn't answer. Try again." };

export async function GET(req: Request) {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  const url = new URL(req.url);
  const network = url.searchParams.get("network");
  if (network !== "onyx" && network !== "mainnet") return Response.json({ error: "bad request" }, { status: 400 });
  const creator = url.searchParams.get("creator") ?? "";
  if (creator && !isAddress(creator)) return Response.json({ error: "bad request" }, { status: 400 });

  const name = url.searchParams.get("name");
  if (name !== null) {
    // USERNAME_RE keeps quotes and backslashes out of the Gno expression the lookup builds.
    if (!USERNAME_RE.test(name)) return Response.json({ error: "bad request" }, { status: 400 });
    try {
      return Response.json({ owner: await addressOfNameOn(network as Network, name, 15_000) });
    } catch {
      const mine = creator ? await registeredBy(network as Network, name, creator).catch(() => false) : false;
      return mine ? Response.json({ owner: creator }) : Response.json(NO_ANSWER, { status: 504 });
    }
  }

  const pkgPath = url.searchParams.get("path") ?? "";
  if (!PATH_RE.test(pkgPath)) return Response.json({ error: "bad request" }, { status: 400 });
  // undefined: no answer. null: answered "not published".
  const rpc = await packageFiles(network as Network, pkgPath, 15_000).catch(() => undefined);
  if (rpc) return Response.json({ exists: true, files: rpc });
  const indexed = creator ? await deployedFiles(network as Network, pkgPath, creator).catch(() => undefined) : undefined;
  if (indexed) return Response.json({ exists: true, files: indexed });
  if (rpc === null || indexed === null) return Response.json({ exists: false, files: null });
  return Response.json(NO_ANSWER, { status: 504 });
}
