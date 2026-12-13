// Builds src/data/anchors.json: the time of every 10,000th block on mainnet and Onyx.
// The app turns a block height into a time by interpolating between these anchors,
// because asking the indexer for every block's time one by one is far too slow.
//
// Run: node scripts/anchors.mjs   (takes a minute or two; safe to re-run)
import { writeFile, readFile } from "node:fs/promises";

const NETWORKS = {
  mainnet: "https://indexer.gno.land/graphql/query",
  onyx: "https://indexer.onyx.testnets.gno.land/graphql/query",
};
const STEP = 10_000;
const CONCURRENCY = 6;
const OUT = new URL("../src/data/anchors.json", import.meta.url);

async function gql(url, query, variables = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query, variables }),
      });
      const json = await res.json();
      if (json.errors) throw new Error(JSON.stringify(json.errors).slice(0, 200));
      return json.data;
    } catch (err) {
      if (attempt >= 4) throw err;
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

async function blockTime(url, height) {
  const data = await gql(url, "query($h:Int!){ getBlocks(where:{height:{eq:$h}}){ height time } }", { h: height });
  const block = data.getBlocks[0];
  return block ? Math.round(new Date(block.time).getTime() / 1000) : null;
}

let previous = {};
try {
  previous = JSON.parse(await readFile(OUT, "utf8"));
} catch {}

const out = { generatedAt: new Date().toISOString(), step: STEP };
for (const [net, url] of Object.entries(NETWORKS)) {
  const latest = (await gql(url, "{ latestBlockHeight }")).latestBlockHeight;
  const known = new Map((previous[net] ?? []).map(([h, t]) => [h, t]));
  const heights = [1];
  for (let h = STEP; h < latest; h += STEP) heights.push(h);
  heights.push(latest);

  const todo = heights.filter((h) => !known.has(h));
  let done = 0;
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (queue.length) {
        const h = queue.shift();
        const t = await blockTime(url, h);
        if (t) known.set(h, t);
        done++;
        if (done % 25 === 0) console.log(`${net}: ${done}/${todo.length}`);
      }
    }),
  );
  out[net] = [...known.entries()].filter(([h]) => heights.includes(h)).sort((a, b) => a[0] - b[0]);
  console.log(`${net}: ${out[net].length} anchors up to height ${latest}`);
}

await writeFile(OUT, JSON.stringify(out) + "\n");
console.log("Wrote", OUT.pathname);
