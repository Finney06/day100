// The words on the cards. Kept in one place so the copy stays consistent and testable.
import { appName, gnolandDay, shortAddress, shortPath, type Network } from "./gnoland";
import type { Persona } from "./persona";
import type { Move, WrappedStats } from "./stats";

const numbers = new Intl.NumberFormat("en-US");
export const fmt = (n: number) => numbers.format(n);

const compactNumbers = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
/** 389,727 -> "389.7K". Small numbers stay exact. */
export const compact = (n: number) => (n < 10_000 ? fmt(n) : compactNumbers.format(n));

const shortDates = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const shortDate = (iso: string) => shortDates.format(new Date(iso));

const dates = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export const formatDate = (iso: string) => dates.format(new Date(iso));

export const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

export const NETWORK_LONG: Record<Network, string> = { mainnet: "mainnet", onyx: "the Onyx testnet" };
export const NETWORK_SHORT: Record<Network, string> = { mainnet: "mainnet", onyx: "Onyx" };

/** How a card names its owner: a sample's label, the @username, or the short address. */
export function whoLabel(s: Pick<WrappedStats, "label" | "name" | "address">): string {
  return s.label ?? (s.name ? `@${s.name}` : shortAddress(s.address));
}

/** "10 PM" */
export function hourLabel(h: number): string {
  const suffix = h < 12 ? "AM" : "PM";
  return `${h % 12 === 0 ? 12 : h % 12} ${suffix}`;
}

/** Rotates a 24-bucket UTC histogram into a time zone that is `offsetHours` ahead of UTC. */
export function localHistogram(utc: number[], offsetHours: number): number[] {
  const shift = Math.round(offsetHours);
  return Array.from({ length: 24 }, (_, h) => utc[(((h - shift) % 24) + 24) % 24] ?? 0);
}

/** The busiest bucket, or null when there's no activity at all. */
export function peakHour(hist: number[]): number | null {
  let best: number | null = null;
  hist.forEach((n, h) => {
    if (n > 0 && (best === null || n > hist[best])) best = h;
  });
  return best;
}

/** Days 0 to 99 that had activity: the cells lit on the 10x10 grid. */
export const daysInWindow = (days: number[]) => days.filter((d) => d >= 0 && d < 100);

/** How old gno.land is, said the way the intro slide says it. */
export function chainAgeLine(today: number, hasMoves: boolean): string {
  if (!hasMoves) return "Your story here hasn't started yet. Let's change that.";
  if (today < 100) return `gno.land turns 100 days old on Dec 21. Here's what you did with the first ${today}.`;
  if (today === 100) return "gno.land turns 100 days old today. Here's what you did with them.";
  return "gno.land turned 100 days old on Dec 21. Here's what you did with them.";
}

export function dayChip(today: number): string {
  if (today < 100) return `Day ${Math.max(0, today)} of 100`;
  return today === 100 ? "Day 100 · today" : "Day 100";
}

export function firstMoveLine(day: number): string {
  if (day < 0) return "Before mainnet even launched. You were here before day one.";
  if (day === 0) return "Launch day. You didn't wait a single day.";
  if (day <= 6) return "Week one. You were here before there was a map.";
  if (day <= 30) return "Month one. The paint was still wet.";
  if (day <= 60) return "Two months in, and you found the door.";
  return "Late? No. Right on time for the good part.";
}

export function hourLine(h: number): string {
  if (h < 5) return "Night owl hours. The blocks never sleep, and neither do you.";
  if (h < 9) return "Early bird. On-chain before most people's first coffee.";
  if (h < 12) return "Morning person. Fresh head, fresh blocks.";
  if (h < 17) return "Office hours. gno.land is part of the day job.";
  if (h < 21) return "Evening shift. After work is when the real work starts.";
  return "Late night. The quiet hours are the productive ones.";
}

/** "250 on Onyx, 36 on mainnet." */
export function networkSplit(s: WrappedStats): string {
  const parts = s.sources.filter((x) => x.txs > 0).sort((a, b) => b.txs - a.txs);
  if (parts.length === 0) return "";
  if (parts.length === 1) return `All of them on ${NETWORK_LONG[parts[0].network]}.`;
  return parts.map((p) => `${fmt(p.txs)} on ${NETWORK_SHORT[p.network]}`).join(", ") + ".";
}

/** Readable app names: "gnomic_airdrop" -> "gnomic airdrop". */
export const appLabel = (name: string) => name.replaceAll("_", " ");

/** One action in plain words: a title, and what it was done to. */
export function moveLine(m: Move): { title: string; detail: string } {
  const path = m.path ? shortPath(m.path) : "";
  switch (m.kind) {
    case "deploy":
      return { title: m.path?.includes("/p/") ? "Published a package" : "Published a realm", detail: path };
    case "send":
      return { title: "Sent GNOT", detail: "a bank transfer" };
    case "run":
      return { title: "Ran a Gno script", detail: "MsgRun" };
    default:
      if (m.arg && m.func === "Register") return { title: "Claimed a username", detail: m.arg };
      if (m.path?.includes("/r/gnoswap/")) return { title: `${m.func ?? "Called"} on GnoSwap`, detail: path };
      return { title: m.func ? `Called ${m.func}` : "Called a realm", detail: m.path ? appName(m.path) : "" };
  }
}

/** A printed page holds about 50 lines of code. */
export const printedPages = (lines: number) => Math.max(1, Math.round(lines / 50));

/** The rule that picked the persona, in plain words. */
export function personaReason(p: Persona, s: WrappedStats, peak: number | null): string {
  switch (p.id) {
    case "newcomer":
      return s.txCount === 0 ? "No transactions yet." : `${s.txCount} ${plural(s.txCount, "transaction")} so far.`;
    case "pioneer":
      return `First move on Day ${s.firstMove ? gnolandDay(s.firstMove.time) : 0}, and ${fmt(s.txCount)} transactions since.`;
    case "architect":
      return `${s.packages.length} ${plural(s.packages.length, "package")} and ${fmt(s.linesOfGno)} lines of Gno.`;
    case "regular":
      return `A ${s.longestStreak}-day streak across ${daysInWindow(s.activeDays).length} active days.`;
    case "explorer":
      return `${s.appsUsed} different realms called.`;
    case "nightowl":
      return `Your busiest hour is ${hourLabel(peak ?? 0)}.`;
    default:
      return "A little of everything. No single habit stood out.";
  }
}

/** The post text for "Share on X". Uses @_gnoland instead of "gno.land" so X
 * doesn't auto-link gno.land first and hijack our personalized Share Card OG preview. */
export function shareText(s: WrappedStats, p: Persona, today: number): string {
  if (s.txCount < 3) {
    const when = today < 100 ? "turns 100 days old on Dec 21" : "just turned 100 days old";
    return `Gno (@_gnoland) ${when}, and my story there is just starting. See your first 100 days:`;
  }
  const bits = [`${fmt(s.txCount)} transactions`];
  if (s.packages.length) bits.push(`${s.packages.length} ${plural(s.packages.length, "package")} shipped`);
  if (s.linesOfGno) bits.push(`${fmt(s.linesOfGno)} lines of Gno`);
  else if (s.appsUsed) bits.push(`${s.appsUsed} realms explored`);
  const list = bits.length > 1 ? `${bits.slice(0, -1).join(", ")} and ${bits[bits.length - 1]}` : bits[0];
  return `My first 100 days on @_gnoland: ${list}. I'm ${p.name}. Find yours:`;
}
