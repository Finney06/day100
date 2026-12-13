// The parts of Adena's injected wallet API (window.adena) that Day 100 uses.
// Reference: https://docs.adena.app (DoContract, SwitchNetwork, error codes).

export interface AdenaResponse<T = Record<string, unknown>> {
  code: number;
  status: "success" | "failure";
  type: string;
  message: string;
  data?: T;
}

export interface AdenaMessage {
  type: string;
  value: Record<string, unknown>;
}

interface AdenaApi {
  AddEstablish(name: string): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse<{ address?: string; chainId?: string }>>;
  SwitchNetwork(chainId: string): Promise<AdenaResponse>;
  DoContract(tx: { messages: AdenaMessage[]; memo?: string }): Promise<
    AdenaResponse<{ hash?: string; height?: string; log?: string; error?: unknown }>
  >;
}

/** Adena's documented codes that the app reacts to. */
export const ADENA = {
  REJECTED: 4000,
  INVALID_FORMAT: 1002,
} as const;

export class AdenaError extends Error {
  constructor(
    readonly type: string,
    message: string,
  ) {
    super(message);
  }
}

export function getAdena(): AdenaApi | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { adena?: AdenaApi }).adena ?? null;
}

/**
 * Connects this site to Adena (Adena asks once), switches to `chainId` if needed, and returns
 * the active account. Throws an AdenaError with a sentence the page can show.
 */
export async function connectAdena(chainId?: string): Promise<{ address: string; chainId: string }> {
  const adena = getAdena();
  if (!adena) throw new AdenaError("NO_ADENA", "Adena isn't installed in this browser. Get it at adena.app.");
  await adena.AddEstablish("Day 100");
  let account = await adena.GetAccount();
  if (account.status !== "success" || !account.data?.address) {
    throw new AdenaError(account.type, "Unlock Adena and try again.");
  }
  if (chainId && account.data.chainId !== chainId) {
    const switched = await adena.SwitchNetwork(chainId);
    if (switched.status !== "success") {
      throw new AdenaError(switched.type, `Switch Adena to the ${chainId} network and try again.`);
    }
    account = await adena.GetAccount();
  }
  const address = account.data?.address;
  if (!address) throw new AdenaError(account.type, "Unlock Adena and try again.");
  return { address, chainId: account.data?.chainId ?? chainId ?? "" };
}

/**
 * The active account if this site is already connected to Adena, or null. Never opens a
 * popup: GetAccount only answers sites the user approved before.
 */
export async function currentAccount(): Promise<{ address: string; chainId: string } | null> {
  const adena = getAdena();
  if (!adena) return null;
  try {
    const res = await adena.GetAccount();
    const address = res.status === "success" ? res.data?.address : undefined;
    return address ? { address, chainId: res.data?.chainId ?? "" } : null;
  } catch {
    return null;
  }
}

/** A failed transaction, said plainly. */
export function explainFailure(res: AdenaResponse<{ log?: string }>): string {
  if (res.code === ADENA.REJECTED) return "You declined it in Adena. Nothing was sent.";
  const log = res.data?.log?.trim();
  return log ? `${res.message} ${log}` : res.message || "The transaction failed.";
}
