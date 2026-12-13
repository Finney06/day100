// GET /deploy/status?network=onyx|mainnet&path=gno.land/... -> { exists, files }
// GET /deploy/status?network=onyx|mainnet&name=nym-...      -> { owner } (an address, or null)
// Local tool only: tells the deploy page what is already on the chain.
import { packageFiles } from "@/lib/chain/indexer";
import { addressOfNameOn } from "@/lib/chain/names";
import { USERNAME_RE, type Network } from "@/lib/gnoland";

export const dynamic = "force-dynamic";

const PATH_RE = /^gno\.land\/[pr]\/[a-z0-9][a-z0-9_-]*(\/[a-z0-9_][a-z0-9_-]*)+$/;

export async function GET(req: Request) {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  const url = new URL(req.url);
  const network = url.searchParams.get("network");
  if (network !== "onyx" && network !== "mainnet") return Response.json({ error: "bad request" }, { status: 400 });

  const name = url.searchParams.get("name");
  if (name !== null) {
    // USERNAME_RE keeps quotes and backslashes out of the Gno expression the lookup builds.
    if (!USERNAME_RE.test(name)) return Response.json({ error: "bad request" }, { status: 400 });
    try {
      return Response.json({ owner: await addressOfNameOn(network, name, 15_000) });
    } catch {
      return Response.json({ error: "The network didn't answer. Try again." }, { status: 504 });
    }
  }

  const pkgPath = url.searchParams.get("path") ?? "";
  if (!PATH_RE.test(pkgPath)) return Response.json({ error: "bad request" }, { status: 400 });
  try {
    const files = await packageFiles(network as Network, pkgPath, 15_000);
    return Response.json({ exists: files !== null, files });
  } catch {
    return Response.json({ error: "The network didn't answer. Try again." }, { status: 504 });
  }
}
