// Where one address stands among everyone on gno.land mainnet, from the network snapshot
// (scripts/chain-snapshot.mjs). Server only: the ranking file is never sent to browsers.
import ranks from "@/data/mainnet-ranks.json";
import type { Standing } from "../stats";

export { networkSummary } from "../network-summary";

/** How many items of a sorted list are below `value`. */
function countBelow(sorted: number[], value: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Where an address stands among every address that has signed a mainnet transaction.
 * `firstHeight` is its first mainnet block and `txs` its mainnet transactions, both read
 * live, so an address newer than the snapshot still gets a place (after everyone in it).
 */
export function standing(firstHeight: number | null, txs: number): Standing | null {
  if (firstHeight === null || txs === 0) return null;
  const firsts = ranks.firstHeights as number[];
  const inSnapshot = firstHeight <= ranks.height;
  const rank = countBelow(firsts, firstHeight) + 1;
  const of = inSnapshot ? firsts.length : firsts.length + 1;

  let fewer = 0;
  let total = 0;
  for (const [n, count] of ranks.txHistogram as [number, number][]) {
    total += count;
    if (n < txs) fewer += count;
  }
  return {
    rank,
    of,
    earlierThan: Math.floor((100 * (of - rank)) / of),
    moreTxsThan: total ? Math.floor((100 * fewer) / total) : 0,
  };
}
