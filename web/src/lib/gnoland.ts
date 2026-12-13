// Facts about gno.land that the whole app relies on.

/** gno.land mainnet (chain gnoland-1) launched on Sep 12, 2026 at 15:00 UTC. */
export const MAINNET_LAUNCH_ISO = "2026-09-12T15:00:00Z";

const LAUNCH_UTC_DAY = Date.UTC(2026, 8, 12); // months are 0-based: 8 = September
const DAY_MS = 86_400_000;

/**
 * Age of gno.land mainnet on a given date, in whole UTC calendar days.
 * Launch day is Day 0, so Dec 21, 2026 is Day 100 ("100 days old").
 */
export function gnolandDay(date: Date | string | number): number {
  const d = new Date(date);
  const utcDay = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((utcDay - LAUNCH_UTC_DAY) / DAY_MS);
}

/** The date gno.land turns 100 days old. */
export const DAY_100 = new Date(Date.UTC(2026, 11, 21));

/** Gno addresses are bech32 with the "g" prefix: "g1" + 38 data characters. */
export const ADDRESS_RE = /^g1[02-9ac-hj-np-z]{38}$/;

export function isAddress(value: string): boolean {
  return ADDRESS_RE.test(value.trim().toLowerCase());
}

/**
 * gno.land usernames: lowercase letters, digits, "_" and "-", starting with a letter.
 * Today's free names look like nym-alice123. The server checks the registry; this only
 * says whether something could be a name.
 */
export const USERNAME_RE = /^[a-z][a-z0-9_-]{2,39}$/;

export function isUsername(value: string): boolean {
  const v = value.trim().toLowerCase().replace(/^@/, "");
  return !ADDRESS_RE.test(v) && USERNAME_RE.test(v);
}

/** g1z98d…nkz0 */
export function shortAddress(address: string): string {
  return address.length > 14 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}

/**
 * Makes a package path readable on a small card:
 * "gno.land/r/g1k2wudgz52w4j5admxsqtsj6ke73h9sz3f6rt7m/blindhat/v1" -> "r/g1k2…t7m/blindhat/v1"
 */
export function shortPath(path: string): string {
  const parts = path.replace(/^gno\.land\//, "").split("/");
  return parts
    .map((p) => (/^g1[02-9ac-hj-np-z]{38}$/.test(p) ? `${p.slice(0, 4)}…${p.slice(-3)}` : p))
    .join("/");
}

/** A path without its version markers: ".../boards2/v1" and ".../app_v3/x" become ".../boards2" and ".../app/x". */
export function versionless(path: string): string {
  return path
    .split("/")
    .filter((p) => !/^v\d+$/.test(p))
    .map((p) => p.replace(/_v\d+$/, ""))
    .join("/");
}

/** Namespaces that are one product with many realms, named after the product. */
const BRANDS: Record<string, string> = { gnoswap: "GnoSwap" };

/**
 * The friendly name of an app: its path after the namespace, without versions, keeping at
 * most the last two parts. "gno.land/r/demo/boards2/v1" -> "boards2",
 * "gno.land/r/nym-alice123/perp_v3/engine" -> "perp/engine".
 * A product's realms keep the product's name: "gno.land/r/gnoswap/router/v1" ->
 * "GnoSwap router", or just "GnoSwap" with `short` (for a single small cell).
 */
export function appName(path: string, short = false): string {
  const [ns, ...rest] = versionless(path).split("/").slice(2);
  const brand = ns ? BRANDS[ns] : undefined;
  if (brand) return short || !rest.length ? brand : `${brand} ${rest[rest.length - 1]}`;
  return rest.length ? rest.slice(-2).join("/") : path;
}

export const NETWORKS = {
  mainnet: {
    label: "mainnet",
    chainId: "gnoland-1",
    indexer: "https://indexer.gno.land/graphql/query",
    rpc: "https://rpc.gno.land:443",
    web: "https://gno.land",
  },
  onyx: {
    label: "Onyx testnet",
    chainId: "onyx-1",
    indexer: "https://indexer.onyx.testnets.gno.land/graphql/query",
    rpc: "https://rpc.onyx.testnets.gno.land:443",
    web: "https://onyx.testnets.gno.land",
  },
} as const;

export type Network = keyof typeof NETWORKS;
