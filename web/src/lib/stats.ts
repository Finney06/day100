import type { Network } from "./gnoland";

export interface AppUse {
  path: string;
  calls: number;
}

/** The whole of gno.land mainnet, from the latest network snapshot. The same for every story. */
export interface NetworkSummary {
  /** The gno.land day the snapshot was taken on. */
  day: number;
  txs: number;
  /** Addresses that have signed at least one mainnet transaction. */
  addresses: number;
  packages: number;
  deployers: number;
  /** Mainnet transactions on each of the first 100 days (index = day). */
  days: number[];
  /** The most-used apps, by how many addresses called them. */
  apps: { name: string; path: string; callers: number }[];
}

/** Where one address stands among everyone on mainnet. */
export interface Standing {
  /** 1 = the first address ever to sign a mainnet transaction. */
  rank: number;
  of: number;
  /** Share of mainnet addresses that arrived later, 0-100. */
  earlierThan: number;
  /** Share of mainnet addresses with fewer transactions, 0-100. */
  moreTxsThan: number;
}

/** One of the address's first actions, told on short stories. */
export interface Move {
  time: string;
  network: Network;
  /** Block height, so anyone can look the transaction up. */
  height?: number;
  kind: "call" | "deploy" | "send" | "run";
  /** The realm called, or the package published. */
  path?: string;
  func?: string;
  /** The first argument of a call, cut short. Only shown for calls the app knows how to word. */
  arg?: string;
}

/** Everything one Day 100 card shows. Built from public chain data only. */
export interface WrappedStats {
  address: string;
  /** The address's gno.land username, without "@", when it has one. */
  name?: string | null;
  /** Shown instead of the address on sample cards. */
  label?: string;
  sample?: boolean;
  generatedAt: string;

  /** The address's first successful transaction on either network. */
  firstMove: { height: number; time: string; network: Network } | null;

  /** Successful transactions signed by this address, both networks. */
  txCount: number;
  /** Which gno.land days (0 = launch day) had at least one transaction. */
  activeDays: number[];
  /** Transactions on each of gno.land's first 100 days (index = day). Older payloads may lack it. */
  dayCounts?: number[];
  longestStreak: number;

  /** Package deployments (MsgAddPackage), counting redeploys. */
  deploys: number;
  /**
   * Packages and realms deployed, one entry per piece of work (redeploys, version suffixes
   * and namespace moves of the same package count once), each shown by its newest path,
   * newest first.
   */
  packages: string[];
  /** Non-blank lines in .gno files, counted once per piece of work (its latest deployment). */
  linesOfGno: number;
  /** A few real lines from the address's most recent realm, shown on the code slide. */
  codeSample?: { path: string; file: string; startLine: number; lines: string[] };

  /** Distinct apps (realms) this address called. */
  appsUsed: number;
  topApps: AppUse[];

  gasUsed: number;
  /** Transactions per UTC hour, 24 buckets. Converted to local time in the browser. */
  hourHistogramUTC: number[];

  /** Share of mainnet addresses with fewer mainnet transactions, 0-100. Null without mainnet activity. */
  percentile: number | null;

  /** The address's first few actions, oldest first. */
  moves?: Move[];

  /** Signed snapshot of this card for share links (?s=…), so link previews can show it. See lib/share.ts. */
  share?: string | null;
  /** Where the address stands on mainnet. Null when it has no mainnet transactions. */
  standing?: Standing | null;
  /** The whole network, for context. */
  network?: NetworkSummary;

  /** Where the numbers came from, so anyone can check them. */
  sources: { network: Network; txs: number; firstHeight: number | null; lastHeight: number | null }[];
}

/** How busy each of the first 100 days was, 0 (quiet) to 1 (busiest), for days with activity. */
export function dayIntensity(s: Pick<WrappedStats, "activeDays" | "dayCounts">): Map<number, number> {
  const out = new Map<number, number>();
  const counts = s.dayCounts;
  const max = counts ? Math.max(1, ...counts) : 1;
  for (const d of s.activeDays) {
    if (d < 0 || d > 99) continue;
    const n = counts?.[d] ?? 0;
    out.set(d, counts ? Math.sqrt(Math.max(n, 1) / max) : 0.6);
  }
  return out;
}

/** Longest run of consecutive days in a sorted list of day numbers. */
export function longestStreak(days: number[]): number {
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of [...days].sort((a, b) => a - b)) {
    run = prev !== null && d === prev + 1 ? run + 1 : d === prev ? run : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}
