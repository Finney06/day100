// gno.land usernames, read from the public user registry (gno.land/r/sys/users).
//
// Mainnet's RPC answers in about a second. The testnet's sometimes hangs, so it is only
// asked when mainnet has no answer, and never for long.
import { isAddress, USERNAME_RE, type Network } from "../gnoland";
import { gql, qeval, qevalString } from "./indexer";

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

/**
 * Whether `caller` registered `name` with a successful Register call to the name registry,
 * read from the indexer. The deploy tool's second opinion when the RPC doesn't answer.
 */
export async function registeredBy(network: Network, name: string, caller: string): Promise<boolean> {
  const { latestBlockHeight } = await gql<{ latestBlockHeight: number }>(network, "{ latestBlockHeight }", {}, 20_000);
  type Calls = { getTransactions: { messages: { value: { pkg_path?: string; func?: string; args?: string[] } }[] }[] };
  const data = await gql<Calls>(
    network,
    `query($a:String!,$lo:Int!){ getTransactions(where:{ success:{eq:true}, block_height:{gt:$lo},
      messages:{ value:{ MsgCall:{ caller:{eq:$a} } } } } limit:500){
      messages { value { ... on MsgCall { pkg_path func args } } } } }`,
    { a: caller, lo: Math.max(0, latestBlockHeight - 400_000) },
    25_000,
  );
  return data.getTransactions.some((tx) =>
    tx.messages.some(
      (m) => m.value.func === "Register" && m.value.pkg_path?.startsWith("gno.land/r/sys/namereg") && m.value.args?.[0] === name,
    ),
  );
}

/** Asks mainnet, then the testnet; a network that fails or times out counts as "no answer". */
async function firstAnswer<T>(ask: (n: Network) => Promise<T | null>): Promise<T | null> {
  for (const network of ["mainnet", "onyx"] as const) {
    const found = await ask(network).catch(() => null);
    if (found) return found;
  }
  return null;
}

/**
 * Who registered `name`, from the indexer's record of successful Register calls to the name
 * registry: the fallback when a network's RPC doesn't answer. Looks back about two weeks.
 */
async function addressOfNameViaIndexer(network: Network, name: string): Promise<string | null> {
  const { latestBlockHeight } = await gql<{ latestBlockHeight: number }>(network, "{ latestBlockHeight }", {}, 15_000);
  type Regs = { getTransactions: { messages: { value: { caller?: string; args?: string[] } }[] }[] };
  const data = await gql<Regs>(
    network,
    `query($lo:Int!){ getTransactions(where:{ success:{eq:true}, block_height:{gt:$lo},
      messages:{ value:{ MsgCall:{ pkg_path:{eq:"gno.land/r/sys/namereg/v0"}, func:{eq:"Register"} } } } } limit:1000){
      messages { value { ... on MsgCall { caller args } } } } }`,
    { lo: Math.max(0, latestBlockHeight - 400_000) },
    20_000,
  );
  for (const tx of data.getTransactions) {
    for (const m of tx.messages) {
      if (m.value.args?.[0] === name && m.value.caller && isAddress(m.value.caller)) return m.value.caller;
    }
  }
  return null;
}

/** The address a username belongs to, or null. */
export async function lookupAddress(name: string): Promise<string | null> {
  if (!USERNAME_RE.test(name)) return null;
  const silent: Network[] = [];
  for (const network of ["mainnet", "onyx"] as const) {
    try {
      const found = await addressOfNameOn(network, name);
      if (found) return found;
    } catch {
      silent.push(network);
    }
  }
  // A registry that didn't answer isn't a "no": the indexer remembers who registered what.
  for (const network of silent) {
    const found = await addressOfNameViaIndexer(network, name).catch(() => null);
    if (found) return found;
  }
  return null;
}

/** The username an address registered, or null. */
export function lookupName(address: string): Promise<string | null> {
  if (!isAddress(address)) return Promise.resolve(null);
  return firstAnswer((n) => nameOfAddressOn(n, address));
}
