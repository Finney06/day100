// Builds one address's Day 100 stats from public chain data, on both networks at once.
//
// The indexer filters by scanning blocks, so a whole-chain lookup is slow (about 9 s on
// mainnet). Splitting the chain into block ranges and reading them in parallel roughly
// halves that, and each finished range is real progress the loading screen can show.
import { gnolandDay, USERNAME_RE, versionless, type Network } from "../gnoland";
import { longestStreak, type AppUse, type Move, type WrappedStats } from "../stats";
import { BlockClock, type Anchor } from "./clock";
import { gql, retry } from "./indexer";
import { networkSummary, standing } from "./network";

const NETWORKS: Network[] = ["mainnet", "onyx"];
/** Parallel block ranges per network. More is faster, but kinder to public servers is fewer. */
const RANGES: Record<Network, number> = { mainnet: 8, onyx: 6 };
const PAGE = 1000;
/** Package families whose code is read for lines of Gno. Plenty for anyone's first 100 days. */
const MAX_FAMILIES = 40;
/** First actions kept for short stories. */
const MOVES = 5;

export interface Progress {
  /** Blocks scanned so far, across both networks. */
  read: number;
  /** Blocks to scan in total. */
  total: number;
}

interface RawTx {
  hash: string;
  block_height: number;
  gas_used: number;
  messages: {
    value: {
      __typename: string;
      caller?: string;
      creator?: string;
      from_address?: string;
      pkg_path?: string;
      func?: string;
      args?: string[] | null;
      package?: { path: string };
    };
  }[];
}

/** One successful transaction signed by the address. */
interface Tx {
  network: Network;
  height: number;
  time: number;
  gas: number;
  /** Realms called (MsgCall). */
  calls: string[];
  /** Packages deployed (MsgAddPackage). */
  deploys: string[];
  /** What the transaction did, told by its first message signed by the address. */
  move: Omit<Move, "time" | "network"> | null;
}

const TX_QUERY = `query($a:String!,$lo:Int!,$hi:Int!,$n:Int!){ getTransactions(
  where:{ success:{eq:true}, block_height:{gt:$lo, lt:$hi}, messages:{ value:{ _or:[
    {MsgCall:{caller:{eq:$a}}}, {MsgAddPackage:{creator:{eq:$a}}}, {MsgRun:{caller:{eq:$a}}}, {BankMsgSend:{from_address:{eq:$a}}}
  ] } } }
  order:{heightAndIndex:ASC} limit:$n){
  hash block_height gas_used messages { value { __typename
    ... on MsgCall { caller pkg_path func args }
    ... on MsgAddPackage { creator package { path } }
    ... on MsgRun { caller }
    ... on BankMsgSend { from_address } } } } }`;

const FILES_QUERY = `query($a:String!,$lo:Int!,$hi:Int!){ getTransactions(
  where:{ success:{eq:true}, block_height:{gt:$lo, lt:$hi}, messages:{ value:{ MsgAddPackage:{ creator:{eq:$a} } } } }
  limit:50){ messages { value { ... on MsgAddPackage { creator package { path files { name body } } } } } } }`;

const BLOCK_QUERY = `query($h:Int!){ getBlocks(where:{ height:{eq:$h} }) { height time } }`;

async function latestHeight(network: Network): Promise<number> {
  const data = await retry(() => gql<{ latestBlockHeight: number }>(network, "{ latestBlockHeight }", {}, 20_000));
  return data.latestBlockHeight;
}

/** The exact time of one block, or null if the indexer doesn't answer quickly. */
async function blockTime(network: Network, height: number): Promise<number | null> {
  try {
    const data = await gql<{ getBlocks: { height: number; time: string }[] }>(network, BLOCK_QUERY, { h: height }, 15_000);
    const t = Date.parse(data.getBlocks?.[0]?.time ?? "");
    return Number.isFinite(t) ? t : null;
  } catch {
    return null;
  }
}

/** Every successful transaction the address signed in blocks [from, to], paging past 1,000. */
async function scanRange(network: Network, address: string, from: number, to: number): Promise<RawTx[]> {
  const seen = new Map<string, RawTx>();
  let lo = from - 1;
  for (let pages = 0; pages < 100; pages++) {
    const data = await retry(() =>
      gql<{ getTransactions: RawTx[] | null }>(network, TX_QUERY, { a: address, lo, hi: to + 1, n: PAGE }),
    );
    const page = data.getTransactions ?? [];
    const before = seen.size;
    for (const t of page) seen.set(t.hash, t);
    if (page.length < PAGE || seen.size === before) break;
    // Start the next page at the last block read, which may hold more of this address's txs.
    lo = page[page.length - 1].block_height - 1;
  }
  return [...seen.values()];
}

/**
 * The transaction, if the address really signed one of its messages. The indexer's filter
 * also matches transactions whose messages it can't decode ("UnexpectedMessage"), for every
 * address, so the signer is checked here rather than trusted.
 */
function toTx(network: Network, address: string, raw: RawTx, clock: BlockClock): Tx | null {
  const calls: string[] = [];
  const deploys: string[] = [];
  let move: Tx["move"] = null;
  for (const m of raw.messages ?? []) {
    const v = m.value;
    if (!v || (v.caller ?? v.creator ?? v.from_address) !== address) continue;
    if (v.__typename === "MsgCall" && v.pkg_path) calls.push(v.pkg_path);
    if (v.__typename === "MsgAddPackage" && v.package?.path) deploys.push(v.package.path);
    move ??= toMove(v);
  }
  if (!move) return null;
  return { network, height: raw.block_height, time: clock.timeOf(raw.block_height), gas: raw.gas_used, calls, deploys, move };
}

/** Calls whose first argument is worth showing: registering a username shows the name. */
const NAMED_ARG = /^gno\.land\/r\/sys\/(namereg|users)(\/|$)/;

function toMove(v: RawTx["messages"][number]["value"]): NonNullable<Tx["move"]> {
  switch (v.__typename) {
    case "MsgCall": {
      const arg = NAMED_ARG.test(v.pkg_path ?? "") && v.func === "Register" ? v.args?.[0]?.slice(0, 40) : undefined;
      return { kind: "call", path: v.pkg_path, func: v.func, ...(arg ? { arg } : {}) };
    }
    case "MsgAddPackage":
      return { kind: "deploy", path: v.package?.path };
    case "MsgRun":
      return { kind: "run" };
    default:
      return { kind: "send" };
  }
}

/** Runs `fn` over `items`, at most `limit` at a time. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return out;
}

/**
 * One piece of work, however many times it was deployed. Builders redeploy as app/v2 or
 * app_v2, and move from their g1 namespace to a username, so the namespace and version
 * suffixes are dropped: "gno.land/r/nym-alice123/app_v3/engine" -> "r/app/engine".
 */
export function familyOf(path: string): string {
  const [, kind = "", , ...rest] = path.split("/");
  const parts = rest.map((seg) => seg.replace(/_v\d+$/, "")).filter((seg) => !/^v\d+$/.test(seg));
  return [kind, ...parts].join("/");
}

/** Non-blank lines in a package's .gno files. */
export function countGnoLines(files: { name: string; body: string }[]): number {
  let n = 0;
  for (const f of files) {
    if (!f.name.endsWith(".gno")) continue;
    for (const line of f.body.split("\n")) if (line.trim() !== "") n++;
  }
  return n;
}

/** Characters that fit on one line of the code card. */
const CARD_WIDTH = 46;

/**
 * Up to ten real lines from a package, for the code slide: an exported function (Render
 * preferred) with a one-line signature, picked so that few lines need cutting short.
 */
export function pickSnippet(path: string, files: { name: string; body: string }[]): WrappedStats["codeSample"] {
  let best: { score: number; sample: NonNullable<WrappedStats["codeSample"]> } | null = null;
  for (const f of files) {
    if (!f.name.endsWith(".gno") || /_(file)?test\.gno$/.test(f.name)) continue;
    const lines = f.body.replaceAll("\r", "").split("\n");
    for (let start = 0; start < lines.length; start++) {
      const first = lines[start];
      const isRender = /^func Render\(/.test(first);
      if (!isRender && !/^func (\([^)]*\) )?[A-Z]\w*\(/.test(first)) continue;
      if (!first.trimEnd().endsWith("{")) continue; // a signature spread over many lines reads as a list, not code
      const take: string[] = [];
      let cut = 0;
      for (let i = start; i < lines.length && take.length < 10; i++) {
        const line = lines[i].replaceAll("\t", "  ");
        if (line.length > CARD_WIDTH) cut++;
        take.push(line.length > CARD_WIDTH ? `${line.slice(0, CARD_WIDTH - 1)}…` : line);
        if (lines[i] === "}") break;
      }
      if (take.length < 4) continue;
      const score = take.length - 2 * cut + (isRender ? 3 : 0);
      if (!best || score > best.score) best = { score, sample: { path, file: f.name, startLine: start + 1, lines: take } };
    }
  }
  return best?.sample;
}

/**
 * Most-called realms first; ties go alphabetically so the order never flickers. Versions of
 * one app (boards2/v1 and boards2/v2) count as one app, shown by its most-called path.
 */
function rankApps(txs: Tx[]): AppUse[] {
  const apps = new Map<string, Map<string, number>>();
  for (const t of txs) {
    for (const path of t.calls) {
      const key = versionless(path);
      const paths = apps.get(key) ?? new Map<string, number>();
      paths.set(path, (paths.get(path) ?? 0) + 1);
      apps.set(key, paths);
    }
  }
  return [...apps.values()]
    .map((paths) => {
      const [path] = [...paths.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0];
      return { path, calls: [...paths.values()].reduce((n, c) => n + c, 0) };
    })
    .sort((a, b) => b.calls - a.calls || a.path.localeCompare(b.path));
}

export async function collectStats(address: string, onProgress?: (p: Progress) => void): Promise<WrappedStats> {
  // 1. How far each chain has got, and the time of its latest block.
  const heights = await Promise.all(NETWORKS.map(latestHeight));
  const latestTimes = await Promise.all(NETWORKS.map((n, i) => blockTime(n, heights[i])));
  const clocks = Object.fromEntries(
    NETWORKS.map((n, i) => {
      const t = latestTimes[i];
      const latest: Anchor | null = t ? [heights[i], Math.round(t / 1000)] : null;
      return [n, new BlockClock(n, latest)];
    }),
  ) as Record<Network, BlockClock>;

  const total = heights.reduce((a, b) => a + b, 0);
  let read = 0;
  onProgress?.({ read, total });

  // 2. Every transaction the address signed, both networks, block ranges in parallel.
  const jobs = NETWORKS.flatMap((network, i) => {
    const top = heights[i];
    const size = Math.ceil(top / RANGES[network]);
    return Array.from({ length: RANGES[network] }, (_, k) => ({
      network,
      from: 1 + k * size,
      to: Math.min(top, (k + 1) * size),
    })).filter((j) => j.from <= j.to);
  });
  const parts = await Promise.all(
    jobs.map(async (j) => {
      const raw = await scanRange(j.network, address, j.from, j.to);
      read += j.to - j.from + 1;
      onProgress?.({ read, total });
      return raw.map((r) => toTx(j.network, address, r, clocks[j.network])).filter((t): t is Tx => t !== null);
    }),
  );
  const txs = parts.flat().sort((a, b) => a.time - b.time || a.height - b.height);

  // 3. The numbers.
  const activeDays = [...new Set(txs.map((t) => gnolandDay(t.time)))].sort((a, b) => a - b);
  const dayCounts = Array.from({ length: 100 }, () => 0);
  for (const t of txs) {
    const d = gnolandDay(t.time);
    if (d >= 0 && d < 100) dayCounts[d]++;
  }
  const hourHistogramUTC = Array.from({ length: 24 }, () => 0);
  for (const t of txs) hourHistogramUTC[new Date(t.time).getUTCHours()]++;

  const deployments = txs.flatMap((t) => t.deploys.map((path) => ({ path, network: t.network, height: t.height, time: t.time })));
  // One entry per piece of work, shown by its newest path, newest first.
  const latestByFamily = new Map<string, (typeof deployments)[number]>();
  for (const d of deployments) latestByFamily.set(familyOf(d.path), d); // txs are oldest first, so the last one wins
  const newestFirst = [...latestByFamily.values()].sort((a, b) => b.time - a.time);
  const packages = newestFirst.map((d) => d.path);
  const apps = rankApps(txs);

  // 4. Lines of Gno: the latest deployment of each piece of work, read from the chain.
  const families = newestFirst.slice(0, MAX_FAMILIES);
  const codes = await mapLimit(families, 6, async (d) => {
    try {
      const data = await retry(() =>
        gql<{ getTransactions: RawFilesTx[] | null }>(d.network, FILES_QUERY, { a: address, lo: d.height - 1, hi: d.height + 1 }),
      );
      const pkg = (data.getTransactions ?? [])
        .flatMap((t) => t.messages)
        .map((m) => m.value?.package)
        .find((p) => p?.path === d.path);
      return { deployment: d, files: pkg?.files ?? [] };
    } catch {
      return { deployment: d, files: [] };
    }
  });
  const linesOfGno = codes.reduce((n, c) => n + countGnoLines(c.files), 0);
  // Newest realm first, then newest package, for the code slide.
  const realmFirst = [...codes].sort(
    (a, b) => Number(b.deployment.path.includes("/r/")) - Number(a.deployment.path.includes("/r/")) || b.deployment.time - a.deployment.time,
  );
  let codeSample: WrappedStats["codeSample"];
  for (const c of realmFirst) {
    codeSample = pickSnippet(c.deployment.path, c.files);
    if (codeSample) break;
  }

  // 5. Where the address stands on mainnet, and its first few actions.
  const onMainnet = txs.filter((t) => t.network === "mainnet");
  const place = standing(onMainnet[0]?.height ?? null, onMainnet.length);
  const moves: Move[] = txs
    .slice(0, MOVES)
    .map((t) => ({ time: new Date(t.time).toISOString(), network: t.network, height: t.height, ...t.move! }));

  // The username the address registered itself (its own Register call). The display name
  // when the registry can't be asked: the testnet RPC is often overloaded. Mainnet first,
  // like the registry lookup.
  const regs = txs.filter((t) => t.move?.func === "Register" && t.move.arg && USERNAME_RE.test(t.move.arg));
  const registered = (regs.filter((t) => t.network === "mainnet").at(-1) ?? regs.at(-1))?.move?.arg ?? null;

  // 6. The first move, with its block's exact time when the indexer has it.
  let firstMove: WrappedStats["firstMove"] = null;
  if (txs.length > 0) {
    const first = txs[0];
    const exact = await blockTime(first.network, first.height);
    firstMove = { height: first.height, time: new Date(exact ?? first.time).toISOString(), network: first.network };
  }

  return {
    address,
    name: registered,
    generatedAt: new Date().toISOString(),
    firstMove,
    txCount: txs.length,
    activeDays,
    dayCounts,
    longestStreak: longestStreak(activeDays),
    deploys: deployments.length,
    packages,
    linesOfGno,
    codeSample,
    appsUsed: apps.length,
    topApps: apps.slice(0, 5),
    gasUsed: txs.reduce((n, t) => n + t.gas, 0),
    hourHistogramUTC,
    percentile: place && onMainnet.length > 1 ? place.moreTxsThan : null,
    moves,
    standing: place,
    network: networkSummary(),
    sources: NETWORKS.map((network) => {
      const mine = txs.filter((t) => t.network === network);
      return {
        network,
        txs: mine.length,
        firstHeight: mine[0]?.height ?? null,
        lastHeight: mine[mine.length - 1]?.height ?? null,
      };
    }),
  };
}

interface RawFilesTx {
  messages: { value: { creator?: string; package?: { path: string; files: { name: string; body: string }[] | null } } }[];
}
