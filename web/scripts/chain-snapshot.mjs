// Builds src/data/mainnet-summary.json and mainnet-ranks.json: what the whole of gno.land
// mainnet has done so far.
//
//   node scripts/chain-snapshot.mjs
//
// It reads every successful mainnet transaction from the public tx-indexer (about a minute)
// and keeps only totals: transactions per day, the most-used realms, and two small
// distributions that let a story say "address #212 to arrive" and "more transactions than
// 93% of addresses". No per-address list is stored.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src/data/mainnet-summary.json");
const RANKS_OUT = join(ROOT, "src/data/mainnet-ranks.json");
const INDEXER = "https://indexer.gno.land/graphql/query";
const RANGES = 12;
/** Ranges read at the same time. The public indexer drops connections past a few. */
const PARALLEL = 3;
const PAGE = 1000;
const LAUNCH_UTC_DAY = Date.UTC(2026, 8, 12);

const TX_QUERY = `query($lo:Int!,$hi:Int!,$n:Int!){ getTransactions(
  where:{ success:{eq:true}, block_height:{gt:$lo, lt:$hi} }
  order:{heightAndIndex:ASC} limit:$n){
  hash block_height messages { value { __typename
    ... on MsgCall { caller pkg_path }
    ... on MsgAddPackage { creator package { path } }
    ... on MsgRun { caller }
    ... on BankMsgSend { from_address } } } } }`;

async function gql(query, variables, timeoutMs = 90_000) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(INDEXER, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) throw new Error(`indexer answered ${res.status}`);
      const json = await res.json();
      if (json.errors?.length) throw new Error(json.errors[0].message);
      return json.data;
    } catch (err) {
      if (attempt >= 12) throw err;
      process.stdout.write(`  retry ${attempt}: ${err.cause?.code ?? err.message}\n`);
      await new Promise((r) => setTimeout(r, Math.min(15_000, 2000 * attempt)));
    }
  }
}

function gnolandDay(ms) {
  const d = new Date(ms);
  return Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - LAUNCH_UTC_DAY) / 86_400_000);
}

/** Same rule as src/lib/gnoland.ts: drop "/v2" parts and "_v2" suffixes. */
function versionless(path) {
  return path
    .split("/")
    .filter((p) => !/^v\d+$/.test(p))
    .map((p) => p.replace(/_v\d+$/, ""))
    .join("/");
}

// ---- Block heights to times, from the same table the app uses, plus the latest block.
const anchors = JSON.parse(readFileSync(join(ROOT, "src/data/anchors.json"), "utf8")).mainnet;
const { latestBlockHeight: top } = await gql("{ latestBlockHeight }", {});
const latest = await gql(`query($h:Int!){ getBlocks(where:{ height:{eq:$h} }) { height time } }`, { h: top });
const topTime = Date.parse(latest.getBlocks[0].time);
const points = anchors[anchors.length - 1][0] < top ? [...anchors, [top, Math.round(topTime / 1000)]] : anchors;

function timeOf(height) {
  let lo = 0;
  let hi = points.length - 1;
  if (height <= points[0][0]) return points[0][1] * 1000;
  if (height >= points[hi][0]) lo = hi - 1;
  else
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (points[mid][0] <= height) lo = mid;
      else hi = mid;
    }
  const [h1, t1] = points[lo];
  const [h2, t2] = points[hi];
  return Math.round((t1 + ((height - h1) * (t2 - t1)) / (h2 - h1)) * 1000);
}

// ---- Read every successful transaction, block ranges in parallel.
async function scanRange(from, to) {
  const seen = new Map();
  let lo = from - 1;
  for (;;) {
    const data = await gql(TX_QUERY, { lo, hi: to + 1, n: PAGE });
    const page = data.getTransactions ?? [];
    const before = seen.size;
    for (const t of page) seen.set(t.hash, t);
    if (page.length < PAGE || seen.size === before) break;
    lo = page[page.length - 1].block_height - 1; // the last block may hold more
  }
  return [...seen.values()];
}

const started = Date.now();
const size = Math.ceil(top / RANGES);
let done = 0;
const parts = new Array(RANGES);
let next = 0;
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    while (next < RANGES) {
      const k = next++;
      const from = 1 + k * size;
      const to = Math.min(top, (k + 1) * size);
      parts[k] = await scanRange(from, to);
      done++;
      process.stdout.write(`  range ${done}/${RANGES} done (${parts[k].length} txs)\n`);
    }
  }),
);
const txs = parts.flat();

// ---- Totals.
const days = Array.from({ length: 100 }, () => 0);
const byAddress = new Map(); // address -> { first, txs }
const realms = new Map(); // versionless path -> { paths: Map<path, calls>, callers: Set }
const packages = new Set();
const deployers = new Set();
let signed = 0;

for (const t of txs) {
  const day = gnolandDay(timeOf(t.block_height));
  if (day >= 0 && day < 100) days[day]++;

  let signer = null;
  for (const m of t.messages ?? []) {
    const v = m.value ?? {};
    signer ??= v.caller ?? v.creator ?? v.from_address ?? null;
    if (v.__typename === "MsgCall" && v.pkg_path) {
      const key = versionless(v.pkg_path);
      const r = realms.get(key) ?? { paths: new Map(), callers: new Set() };
      r.paths.set(v.pkg_path, (r.paths.get(v.pkg_path) ?? 0) + 1);
      if (v.caller) r.callers.add(v.caller);
      realms.set(key, r);
    }
    if (v.__typename === "MsgAddPackage" && v.package?.path) {
      packages.add(v.package.path);
      if (v.creator) deployers.add(v.creator);
    }
  }
  if (!signer) continue; // messages the indexer can't decode carry no signer
  signed++;
  const a = byAddress.get(signer);
  if (a) {
    a.txs++;
    a.first = Math.min(a.first, t.block_height);
  } else byAddress.set(signer, { first: t.block_height, txs: 1 });
}

// Apps: realms grouped the way people think of them. Everything under r/gnoswap is
// GnoSwap; otherwise a builder's numbered rewrites (bubblerumble2..6) are one app.
// System realms and wrapped GNOT (plumbing every swap goes through) aren't apps.
const NOT_APPS = [/^gno\.land\/r\/sys\//, /^gno\.land\/r\/gnoland\/wugnot$/];
function appKey(path) {
  const [, , ns = "", first = ""] = versionless(path).split("/");
  return ns === "gnoswap" ? "gnoswap" : `${ns}/${first.replace(/\d+$/, "")}`;
}
const apps = new Map(); // key -> { paths: Map<path, calls>, callers: Set }
for (const [key, r] of realms) {
  const [first] = [...r.paths.keys()];
  if (NOT_APPS.some((re) => re.test(first))) continue;
  const k = appKey(first);
  const a = apps.get(k) ?? { paths: new Map(), callers: new Set() };
  for (const [p, n] of r.paths) a.paths.set(p, (a.paths.get(p) ?? 0) + n);
  for (const c of r.callers) a.callers.add(c);
  apps.set(k, a);
}
const topApps = [...apps.entries()]
  .map(([key, a]) => {
    const [path] = [...a.paths.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0];
    const name = key === "gnoswap" ? "GnoSwap" : key.split("/")[1] || key;
    return { name, path, callers: a.callers.size, calls: [...a.paths.values()].reduce((n, c) => n + c, 0) };
  })
  .sort((a, b) => b.callers - a.callers || b.calls - a.calls || a.name.localeCompare(b.name))
  .slice(0, 12);

const topRealms = [...realms.values()]
  .map((r) => {
    const [path] = [...r.paths.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    const calls = [...r.paths.values()].reduce((n, c) => n + c, 0);
    return { path, callers: r.callers.size, calls };
  })
  .sort((a, b) => b.callers - a.callers || b.calls - a.calls || a.path.localeCompare(b.path))
  .slice(0, 20);

const firstHeights = [...byAddress.values()].map((a) => a.first).sort((a, b) => a - b);
const histogram = new Map();
for (const a of byAddress.values()) histogram.set(a.txs, (histogram.get(a.txs) ?? 0) + 1);
const txHistogram = [...histogram.entries()].sort((a, b) => a[0] - b[0]);

const summary = {
  network: "mainnet",
  generatedAt: new Date().toISOString(),
  height: top,
  heightTime: new Date(topTime).toISOString(),
  day: gnolandDay(topTime),
  txs: txs.length,
  signedTxs: signed,
  addresses: byAddress.size,
  packages: packages.size,
  deployers: deployers.size,
  realms: realms.size,
  days,
  topApps,
  topRealms,
};
// Who arrived when, and how many transactions each address signed: only distributions,
// no addresses. Read on the server to place one address among everyone else.
const ranks = { height: top, firstHeights, txHistogram };
writeFileSync(OUT, JSON.stringify(summary, null, 1));
writeFileSync(RANKS_OUT, JSON.stringify(ranks));
const snapshot = summary;
console.log(
  `mainnet to block ${top} (day ${snapshot.day}): ${snapshot.txs} txs, ${snapshot.addresses} addresses, ` +
    `${snapshot.packages} packages by ${snapshot.deployers} deployers, ${snapshot.realms} realms called. ` +
    `${Math.round((Date.now() - started) / 1000)} s.`,
);
