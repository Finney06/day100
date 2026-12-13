// gno.land usernames, read from the public user registry (gno.land/r/sys/users).
//
// Mainnet's RPC answers in about a second. The testnet's sometimes hangs, so it is only
// asked when mainnet has no answer, and never for long.
import { isAddress, USERNAME_RE, type Network } from "../gnoland";
import { qeval, qevalString } from "./indexer";

const USERS = "gno.land/r/sys/users";
const TIMEOUT_MS: Record<Network, number> = { mainnet: 8_000, onyx: 5_000 };

// USERNAME_RE is strict on purpose: the name is placed inside a Gno string literal, so
// quotes and backslashes can never get in.

/** "@Nym-Alice123 " -> "nym-alice123", or null if it can't be a username. */
export function parseUsername(input: string): string | null {
  const name = input.trim().replace(/^@/, "").toLowerCase();
  if (isAddress(name)) return null;
  return USERNAME_RE.test(name) ? name : null;
}

/** The address that owns a username on one network, or null if nobody does. Throws if the network doesn't answer. */
export async function addressOfNameOn(network: Network, name: string, timeoutMs = TIMEOUT_MS[network]): Promise<string | null> {
  const expr = `func() string { d, _ := ResolveName("${name}"); if d == nil { return "" }; return d.Addr().String() }()`;
  const addr = qevalString(await qeval(network, USERS, expr, timeoutMs));
  return addr && isAddress(addr) ? addr : null;
}

async function nameOfAddressOn(network: Network, address: string): Promise<string | null> {
  const expr = `func() string { d := ResolveAddress(address("${address}")); if d == nil { return "" }; return d.Name() }()`;
  return qevalString(await qeval(network, USERS, expr, TIMEOUT_MS[network])) || null;
}

/** Asks mainnet, then the testnet; a network that fails or times out counts as "no answer". */
async function firstAnswer<T>(ask: (n: Network) => Promise<T | null>): Promise<T | null> {
  for (const network of ["mainnet", "onyx"] as const) {
    const found = await ask(network).catch(() => null);
    if (found) return found;
  }
  return null;
}

/** The address a username belongs to, or null. */
export function lookupAddress(name: string): Promise<string | null> {
  if (!USERNAME_RE.test(name)) return Promise.resolve(null);
  return firstAnswer((n) => addressOfNameOn(n, name));
}

/** The username an address registered, or null. */
export function lookupName(address: string): Promise<string | null> {
  if (!isAddress(address)) return Promise.resolve(null);
  return firstAnswer((n) => nameOfAddressOn(n, address));
}
