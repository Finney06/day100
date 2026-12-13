// The whole of gno.land mainnet, from the latest network snapshot (scripts/chain-snapshot.mjs).
// Small and public: the browser may load it (the sample stories do).
import summary from "@/data/mainnet-summary.json";
import type { NetworkSummary } from "./stats";

/** Apps shown on a story: the most-used ones, by how many addresses called them. */
const APPS_SHOWN = 5;

export function networkSummary(): NetworkSummary {
  return {
    day: summary.day,
    txs: summary.txs,
    addresses: summary.addresses,
    packages: summary.packages,
    deployers: summary.deployers,
    days: summary.days,
    apps: summary.topApps.slice(0, APPS_SHOWN).map(({ name, path, callers }) => ({ name, path, callers })),
  };
}
