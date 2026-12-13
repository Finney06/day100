// Claiming the Day 100 badge: one MsgCall to the realm's Claim function, signed in Adena.
import { AdenaError, connectAdena, explainFailure, getAdena } from "./adena";
import { NETWORKS, type Network } from "./gnoland";
import type { WrappedStats } from "./stats";

/**
 * Where the Day 100 realm lives. Set NEXT_PUBLIC_DAY100_REALM and NEXT_PUBLIC_DAY100_NETWORK
 * when deploying the site; the defaults point at the testnet build.
 */
export const REALM: { path: string; network: Network } = {
  path: process.env.NEXT_PUBLIC_DAY100_REALM ?? "gno.land/r/nym-finney001/day100",
  network: process.env.NEXT_PUBLIC_DAY100_NETWORK === "mainnet" ? "mainnet" : "onyx",
};

/** The realm's page on gnoweb, where the wall and the board live. */
export const realmPage = () => `${NETWORKS[REALM.network].web}${REALM.path.replace(/^gno\.land/, "")}`;

/**
 * The app to suggest as the visitor's vote: their most-called realm, skipping system realms
 * and Day 100 itself. Null when there's nothing sensible to suggest.
 */
export function suggestedVote(stats: WrappedStats): string | null {
  const pick = stats.topApps.find((a) => /^gno\.land\/r\//.test(a.path) && !a.path.startsWith("gno.land/r/sys/") && a.path !== REALM.path);
  return pick?.path ?? null;
}

export type ClaimResult =
  | { ok: true; hash: string; address: string }
  | { ok: false; message: string; alreadyClaimed?: boolean };

/** Asks Adena to sign Claim(favorite). `favorite` is a realm path or "" for no vote. */
export async function claimBadge(favorite: string): Promise<ClaimResult> {
  try {
    const net = NETWORKS[REALM.network];
    const account = await connectAdena(net.chainId);
    const adena = getAdena();
    if (!adena) throw new AdenaError("NO_ADENA", "Adena isn't installed in this browser.");
    const res = await adena.DoContract({
      messages: [
        {
          type: "/vm.m_call",
          value: { caller: account.address, send: "", pkg_path: REALM.path, func: "Claim", args: [favorite] },
        },
      ],
      memo: "Day 100 badge",
    });
    if (res.status === "success" && res.data?.hash) return { ok: true, hash: res.data.hash, address: account.address };
    if ((res.data?.log ?? "").includes("already claimed")) {
      return { ok: false, alreadyClaimed: true, message: "This wallet already has its Day 100 badge." };
    }
    return { ok: false, message: explainFailure(res) };
  } catch (e) {
    return { ok: false, message: e instanceof AdenaError ? e.message : "Couldn't reach Adena. Unlock it and try again." };
  }
}
