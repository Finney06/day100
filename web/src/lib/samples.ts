import { networkSummary } from "./network-summary";
import type { WrappedStats } from "./stats";

// Sample cards for the landing page and for design work. They are clearly labelled
// "Sample" in the app and never pretend to be real addresses.

function hours(peaks: Record<number, number>): number[] {
  return Array.from({ length: 24 }, (_, h) => peaks[h] ?? 0);
}

function range(from: number, to: number, skip: number[] = []): number[] {
  const out: number[] = [];
  for (let d = from; d <= to; d++) if (!skip.includes(d)) out.push(d);
  return out;
}

/** Spreads a sample's transactions over its active days, unevenly, the same way every time. */
function spread(days: number[], total: number, seed: number): number[] {
  const counts = Array.from({ length: 100 }, () => 0);
  if (days.length === 0) return counts;
  const weights = days.map((d, i) => 1 + (((d * 37 + i * 11 + seed) % 17) / 17) ** 2 * 6);
  const sum = weights.reduce((a, b) => a + b, 0);
  let left = total;
  days.forEach((d, i) => {
    const n = i === days.length - 1 ? left : Math.max(1, Math.round((weights[i] / sum) * total));
    counts[d] = Math.max(1, Math.min(n, left - (days.length - 1 - i)));
    left -= counts[d];
  });
  return counts;
}

const RAW: Record<string, WrappedStats> = {
  "sample-architect": {
    address: "sample-architect",
    label: "Sample builder",
    sample: true,
    generatedAt: "2026-12-12T21:00:00Z",
    firstMove: { height: 39649, time: "2026-09-29T11:04:00Z", network: "onyx" },
    txCount: 286,
    activeDays: [
      17, 18, 19, 23, 24, 31, 38, 39, 45, 52, 53, 54, 60, 61, 66,
      ...range(72, 80), 84, 85, 86, 88, 89, 90, 91,
    ],
    longestStreak: 9,
    deploys: 14,
    packages: [
      "gno.land/r/sample/tavern/notes/v2",
      "gno.land/p/sample/pagediff/v1",
      "gno.land/r/sample/tavern/notes/v1",
      "gno.land/p/sample/pagediff/v0",
      "gno.land/r/sample/questdemo/v4",
      "gno.land/p/sample/blindhat/v1",
    ],
    linesOfGno: 2496,
    codeSample: {
      path: "gno.land/r/sample/tavern/notes/v2",
      file: "render.gno",
      startLine: 12,
      lines: [
        "func Render(path string) string {",
        "\tif path == \"\" {",
        "\t\treturn renderIndex()",
        "\t}",
        "\tnote, ok := notes.Get(path)",
        "\tif !ok {",
        "\t\treturn \"Note not found.\"",
        "\t}",
        "\treturn note.(*Note).Markdown()",
        "}",
      ],
    },
    appsUsed: 6,
    topApps: [
      { path: "gno.land/r/sample/tavern/notes/v2", calls: 142 },
      { path: "gno.land/r/sys/users", calls: 18 },
      { path: "gno.land/r/gnoland/blog", calls: 9 },
      { path: "gno.land/r/demo/boards2/v1", calls: 4 },
    ],
    gasUsed: 572_538_316,
    hourHistogramUTC: hours({ 19: 22, 20: 41, 21: 63, 22: 70, 23: 38, 0: 12, 14: 9, 15: 14, 16: 17 }),
    percentile: 91,
    standing: { rank: 212, of: 5636, earlierThan: 96, moreTxsThan: 91 },
    sources: [
      { network: "onyx", txs: 250, firstHeight: 39649, lastHeight: 1813784 },
      { network: "mainnet", txs: 36, firstHeight: 113002, lastHeight: 2237448 },
    ],
  },

  "sample-explorer": {
    address: "sample-explorer",
    label: "Sample explorer",
    sample: true,
    generatedAt: "2026-12-12T21:00:00Z",
    firstMove: { height: 412_337, time: "2026-10-03T08:41:00Z", network: "mainnet" },
    txCount: 131,
    activeDays: [21, 22, 29, 30, 36, 44, 47, 51, 58, 63, 64, 65, 70, 77, 82, 89],
    longestStreak: 3,
    deploys: 0,
    packages: [],
    linesOfGno: 0,
    appsUsed: 23,
    topApps: [
      { path: "gno.land/r/gnoswap/router/v1", calls: 37 },
      { path: "gno.land/r/demo/boards2/v1", calls: 21 },
      { path: "gno.land/r/sys/users", calls: 6 },
      { path: "gno.land/r/leon/hor", calls: 5 },
    ],
    gasUsed: 98_120_440,
    hourHistogramUTC: hours({ 7: 8, 8: 19, 9: 25, 12: 14, 13: 18, 17: 22, 18: 16, 20: 9 }),
    percentile: 64,
    standing: { rank: 1890, of: 5636, earlierThan: 66, moreTxsThan: 64 },
    sources: [{ network: "mainnet", txs: 131, firstHeight: 412_337, lastHeight: 2_201_118 }],
  },

  "sample-newcomer": {
    address: "sample-newcomer",
    label: "Sample newcomer",
    sample: true,
    generatedAt: "2026-12-12T21:00:00Z",
    firstMove: { height: 2_219_604, time: "2026-12-10T19:12:00Z", network: "mainnet" },
    txCount: 1,
    activeDays: [89],
    longestStreak: 1,
    deploys: 0,
    packages: [],
    linesOfGno: 0,
    appsUsed: 1,
    topApps: [{ path: "gno.land/r/sys/namereg/v0", calls: 1 }],
    gasUsed: 2_310_118,
    hourHistogramUTC: hours({ 19: 1 }),
    percentile: null,
    moves: [
      {
        time: "2026-12-10T19:12:00Z",
        network: "mainnet",
        height: 2_219_604,
        kind: "call",
        path: "gno.land/r/sys/namereg/v0",
        func: "Register",
        arg: "nym-newcomer001",
      },
    ],
    standing: { rank: 5582, of: 5636, earlierThan: 0, moreTxsThan: 0 },
    sources: [{ network: "mainnet", txs: 1, firstHeight: 2_219_604, lastHeight: 2_219_604 }],
  },
};

/** Samples with a per-day breakdown, so their activity grids show busy and quiet days. */
export const SAMPLES: Record<string, WrappedStats> = Object.fromEntries(
  Object.entries(RAW).map(([id, s], i) => [
    id,
    { ...s, dayCounts: spread(s.activeDays, s.txCount, i * 5 + 3), network: networkSummary() },
  ]),
);
