// Block heights to times. Transactions on the indexer carry a block height but no time, so
// times come from a table of known blocks (src/data/anchors.json, one every 10,000 blocks)
// plus the chain's latest block, read fresh on each lookup.
import anchors from "@/data/anchors.json";
import type { Network } from "../gnoland";

/** [block height, unix seconds] */
export type Anchor = [number, number];

const KNOWN: Record<Network, Anchor[]> = {
  mainnet: anchors.mainnet as Anchor[],
  onyx: anchors.onyx as Anchor[],
};

export class BlockClock {
  private readonly points: Anchor[];

  constructor(network: Network, latest?: Anchor | null) {
    const known = KNOWN[network];
    const last = known[known.length - 1];
    this.points = latest && latest[0] > last[0] && latest[1] >= last[1] ? [...known, latest] : known;
  }

  /** The time of a block, in unix milliseconds, interpolated between the nearest known blocks. */
  timeOf(height: number): number {
    const p = this.points;
    if (p.length === 1 || height <= p[0][0]) return p[0][1] * 1000;
    let lo = 0;
    let hi = p.length - 1;
    if (height >= p[hi][0]) {
      lo = hi - 1; // past the last known block: carry on at the most recent pace
    } else {
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (p[mid][0] <= height) lo = mid;
        else hi = mid;
      }
    }
    const [h1, t1] = p[lo];
    const [h2, t2] = p[hi];
    return Math.round((t1 + ((height - h1) * (t2 - t1)) / (h2 - h1)) * 1000);
  }
}
