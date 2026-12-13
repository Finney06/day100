// Read-only access to gno.land's public chain data: the tx-indexer (GraphQL) and the RPC.
// Everything here runs on the server, inside the /api/stats route.
import { NETWORKS, type Network } from "../gnoland";

export class ChainError extends Error {}

/** One GraphQL query against a network's public tx-indexer. */
export async function gql<T>(
  network: Network,
  query: string,
  variables: Record<string, unknown> = {},
  timeoutMs = 45_000,
): Promise<T> {
  const res = await fetch(NETWORKS[network].indexer, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
  if (!res.ok) throw new ChainError(`The ${NETWORKS[network].label} indexer answered ${res.status}.`);
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (json.errors?.length) throw new ChainError(json.errors[0].message);
  if (!json.data) throw new ChainError(`The ${NETWORKS[network].label} indexer sent an empty answer.`);
  return json.data;
}

/** Runs `fn`, and once more after a short pause if it fails. Public endpoints blip. */
export async function retry<T>(fn: () => Promise<T>, pauseMs = 800): Promise<T> {
  try {
    return await fn();
  } catch {
    await new Promise((r) => setTimeout(r, pauseMs));
    return fn();
  }
}

/** One read-only ABCI query. `error` is the chain's own answer (such as "package not found"). */
async function abciQuery(
  network: Network,
  path: string,
  data: string,
  timeoutMs: number,
): Promise<{ data: string; error: string | null }> {
  const body = {
    jsonrpc: "2.0",
    id: 1,
    method: "abci_query",
    params: { path, data: Buffer.from(data).toString("base64") },
  };
  const res = await fetch(NETWORKS[network].rpc, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
  if (!res.ok) throw new ChainError(`The ${NETWORKS[network].label} RPC answered ${res.status}.`);
  const json = (await res.json()) as {
    result?: { response?: { ResponseBase?: { Error?: unknown; Data?: string | null; Log?: string } } };
  };
  const base = json.result?.response?.ResponseBase;
  if (!base) throw new ChainError(`The ${NETWORKS[network].label} RPC sent an unexpected answer.`);
  if (base.Error) return { data: "", error: base.Log || "The query failed." };
  return { data: base.Data ? Buffer.from(base.Data, "base64").toString("utf8") : "", error: null };
}

/**
 * Evaluates a read-only Gno expression in a package (ABCI vm/qeval) and returns the raw
 * result, such as `("nym-alice123" string)`.
 */
export async function qeval(network: Network, pkgPath: string, expr: string, timeoutMs = 20_000): Promise<string> {
  const r = await abciQuery(network, "vm/qeval", `${pkgPath}.${expr}`, timeoutMs);
  if (r.error) throw new ChainError(r.error);
  return r.data;
}

/** The files of a package already on chain, or null when nothing is deployed at that path. */
export async function packageFiles(network: Network, pkgPath: string, timeoutMs = 20_000): Promise<string[] | null> {
  const r = await abciQuery(network, "vm/qfile", pkgPath, timeoutMs);
  if (r.error) return null;
  return r.data.split("\n").filter(Boolean);
}

/** What a network holds at a package path. */
export type PackageState =
  | { status: "live" }
  | { status: "inert"; height: number | null; reason: string }
  | { status: "absent" };

/**
 * Whether the package at `pkgPath` is live, waiting for approval, or absent.
 *
 * Both gno.land networks run the "inert" code submission policy: a published package is
 * stored but stays switched off until one of the chain's package approvers enables it.
 * Until then vm/qfile answers "not available", the same as for a path nobody used, so
 * only vm/qpkgmeta_json can tell "submitted" from "never published".
 */
export async function packageStatus(network: Network, pkgPath: string, timeoutMs = 20_000): Promise<PackageState> {
  const r = await abciQuery(network, "vm/qpkgmeta_json", pkgPath, timeoutMs);
  if (r.error) throw new ChainError(r.error);
  const meta = JSON.parse(r.data) as { status?: string; height?: number; reason?: string };
  if (meta.status === "live") return { status: "live" };
  if (meta.status === "absent") return { status: "absent" };
  if (meta.status === "inert") return { status: "inert", height: meta.height ?? null, reason: meta.reason ?? "" };
  throw new ChainError(`The ${NETWORKS[network].label} RPC reported an unknown package status.`);
}

/**
 * The file names of the package `creator` published at `pkgPath`, read from the indexer,
 * or null if they haven't published it. A second opinion for when the RPC is overloaded:
 * it can time out, or answer from a node that hasn't caught up yet.
 */
export async function deployedFiles(network: Network, pkgPath: string, creator: string): Promise<string[] | null> {
  const { latestBlockHeight } = await gql<{ latestBlockHeight: number }>(network, "{ latestBlockHeight }", {}, 20_000);
  type Found = { getTransactions: { messages: { value: { package?: { path: string; files: { name: string }[] } } }[] }[] };
  const data = await gql<Found>(
    network,
    `query($a:String!,$lo:Int!){ getTransactions(where:{ success:{eq:true}, block_height:{gt:$lo},
      messages:{ value:{ MsgAddPackage:{ creator:{eq:$a} } } } } limit:200){
      messages { value { ... on MsgAddPackage { package { path files { name } } } } } } }`,
    // About two weeks of blocks: plenty for a hackathon, and keeps the search quick.
    { a: creator, lo: Math.max(0, latestBlockHeight - 400_000) },
    25_000,
  );
  for (const tx of data.getTransactions) {
    for (const m of tx.messages) {
      if (m.value.package?.path === pkgPath) return m.value.package.files.map((f) => f.name);
    }
  }
  return null;
}

/** Reads the value out of a qeval string result: `("abc" string)` -> "abc". */
export function qevalString(raw: string): string | null {
  const m = /^\("((?:[^"\\]|\\.)*)" string\)\s*$/.exec(raw.trim());
  return m ? JSON.parse(`"${m[1]}"`) : null;
}
