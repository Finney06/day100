"use client";

import { useEffect, useState } from "react";
import { ADENA, AdenaError, connectAdena, currentAccount, explainFailure, getAdena } from "@/lib/adena";
import { NETWORKS, isAddress, shortAddress, type Network } from "@/lib/gnoland";
import type { LocalPackage } from "./packages";

type Status =
  | { state: "live" }
  | { state: "pending"; height: number | null }
  | { state: "missing" }
  | { state: "unknown"; message: string };

type StatusReply = { state?: "live" | "pending" | "missing"; height?: number | null; error?: string };

function toStatus(j: StatusReply): Status {
  if (j.state === "live") return { state: "live" };
  if (j.state === "missing") return { state: "missing" };
  if (j.state === "pending") return { state: "pending", height: j.height ?? null };
  return { state: "unknown", message: j.error ?? "Couldn't check." };
}

/** Submitted is enough to unlock the next step: approvers type-check a package only when they enable it. */
const submitted = (s: Status | null | undefined) => s?.state === "live" || s?.state === "pending";
type Job = { state: "waiting" } | { state: "done"; hash: string } | { state: "failed"; message: string };
/** Who owns the username on a network: an address, nobody, or no answer. */
type NameStatus = { state: "owned"; owner: string } | { state: "free" } | { state: "unknown" };

const key = (network: Network, path: string) => `${network}:${path}`;
/** The namespace of a path: "gno.land/r/<namespace>/day100". */
const namespaceOf = (path: string) => path.split("/")[2] ?? "";

export function DeployPanel({ packages }: { packages: LocalPackage[] }) {
  const [network, setNetwork] = useState<Network>("onyx");
  const [account, setAccount] = useState<{ address: string; chainId: string } | null>(null);
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [jobs, setJobs] = useState<Record<string, Job>>({});
  const [walletError, setWalletError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [nameJob, setNameJob] = useState<Job | null>(null);
  const [names, setNames] = useState<Record<string, NameStatus>>({});
  // Packages under a username (not a g1 address) need that name registered first.
  const firstNs = packages[0] ? namespaceOf(packages[0].path) : "";
  const nymName = firstNs.startsWith("nym-") ? firstNs : null;

  // If this site is already connected to Adena, read the wallet quietly (no popup), so the
  // checks below can ask the indexer about it straight away.
  useEffect(() => {
    let cancelled = false;
    void currentAccount().then((acct) => {
      if (!cancelled && acct) setAccount((a) => a ?? acct);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Who would have published these: the username's owner, else the connected wallet.
  const nameNow = names[network];
  const creator = nameNow?.state === "owned" ? nameNow.owner : (account?.address ?? "");

  // Is each path already published on this network?
  useEffect(() => {
    let cancelled = false;
    for (const pkg of packages) {
      const ns = namespaceOf(pkg.path);
      const by = isAddress(ns) ? ns : creator;
      const q = `network=${network}&path=${encodeURIComponent(pkg.path)}${by ? `&creator=${by}` : ""}`;
      fetch(`/deploy/status?${q}`, { cache: "no-store" })
        .then((r) => r.json() as Promise<StatusReply>)
        .then((j) => {
          if (cancelled) return;
          setStatus((s) => ({ ...s, [key(network, pkg.path)]: toStatus(j) }));
        })
        .catch(() => {
          if (!cancelled) setStatus((s) => ({ ...s, [key(network, pkg.path)]: { state: "unknown", message: "Couldn't check." } }));
        });
    }
    return () => {
      cancelled = true;
    };
  }, [network, packages, round, creator]);

  // Does a wallet already own the username on this network?
  useEffect(() => {
    if (!nymName) return;
    let cancelled = false;
    const by = account?.address ? `&creator=${account.address}` : "";
    fetch(`/deploy/status?network=${network}&name=${nymName}${by}`, { cache: "no-store" })
      .then((r) => r.json() as Promise<{ owner?: string | null; error?: string }>)
      .then((j) => {
        if (cancelled) return;
        const next: NameStatus = j.error ? { state: "unknown" } : j.owner ? { state: "owned", owner: j.owner } : { state: "free" };
        setNames((s) => ({ ...s, [network]: next }));
      })
      .catch(() => {
        if (!cancelled) setNames((s) => ({ ...s, [network]: { state: "unknown" } }));
      });
    return () => {
      cancelled = true;
    };
  }, [network, nymName, round, account?.address]);

  async function connect() {
    setWalletError(null);
    try {
      setAccount(await connectAdena(NETWORKS[network].chainId));
    } catch (e) {
      setWalletError(e instanceof AdenaError ? e.message : "Couldn't reach Adena. Unlock it and try again.");
    }
  }

  async function publish(pkg: LocalPackage) {
    const k = key(network, pkg.path);
    setJobs((j) => ({ ...j, [k]: { state: "waiting" } }));
    try {
      const acct = await connectAdena(NETWORKS[network].chainId);
      setAccount(acct);
      const ns = namespaceOf(pkg.path);
      if (isAddress(ns) && ns !== acct.address) {
        throw new AdenaError("ACCOUNT", `This path belongs to ${shortAddress(ns)}. Switch Adena to that account first.`);
      }
      const adena = getAdena();
      if (!adena) throw new AdenaError("NO_ADENA", "Adena isn't installed in this browser.");
      const body = { name: pkg.name, path: pkg.path, files: pkg.files };
      let res = await adena.DoContract({
        messages: [{ type: "/vm.m_addpkg", value: { creator: acct.address, package: body, send: "", max_deposit: "" } }],
        memo: "Day 100",
      });
      if (res.code === ADENA.INVALID_FORMAT) {
        // Adena's docs name the field "deposit"; older builds only accept that shape.
        res = await adena.DoContract({
          messages: [{ type: "/vm.m_addpkg", value: { creator: acct.address, deposit: "", package: body } }],
          memo: "Day 100",
        });
      }
      if (res.status === "success" && res.data?.hash) {
        setJobs((j) => ({ ...j, [k]: { state: "done", hash: res.data!.hash! } }));
        setRound((r) => r + 1);
      } else {
        setJobs((j) => ({ ...j, [k]: { state: "failed", message: explainFailure(res) } }));
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong talking to Adena.";
      setJobs((j) => ({ ...j, [k]: { state: "failed", message } }));
    }
  }

  async function registerName() {
    if (!nymName) return;
    setNameJob({ state: "waiting" });
    try {
      const acct = await connectAdena(NETWORKS[network].chainId);
      setAccount(acct);
      const adena = getAdena();
      if (!adena) throw new AdenaError("NO_ADENA", "Adena isn't installed in this browser.");
      const res = await adena.DoContract({
        messages: [
          {
            type: "/vm.m_call",
            value: { caller: acct.address, send: "", pkg_path: "gno.land/r/sys/namereg/v0", func: "Register", args: [nymName] },
          },
        ],
        memo: "Day 100",
      });
      if (res.status === "success" && res.data?.hash) {
        setNameJob({ state: "done", hash: res.data.hash });
        setRound((r) => r + 1);
      } else {
        setNameJob({ state: "failed", message: explainFailure(res) });
      }
    } catch (e) {
      setNameJob({ state: "failed", message: e instanceof Error ? e.message : "Something went wrong talking to Adena." });
    }
  }

  const net = NETWORKS[network];
  const nameStatus = names[network];
  // The name is owned, but not by the wallet Adena has connected.
  const nameMismatch = nameStatus?.state === "owned" && account !== null && account.address !== nameStatus.owner;
  const nameMissing = nymName !== null && (nameStatus?.state === "free" || nameMismatch);
  // The username is step 1 when there is one, so the packages count from 2.
  const offset = nymName ? 1 : 0;
  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-6 py-14 text-mist">
      <p className="font-mono text-xs tracking-[0.16em] text-mint uppercase">Local tool · only on this computer</p>
      <h1 className="mt-3 font-display text-4xl font-bold tracking-tight">Publish Day 100 to gno.land</h1>
      <p className="mt-3 max-w-2xl text-mist/70">
        Publishes this project&rsquo;s {packages.length} Gno packages, straight from your Adena wallet. You approve each one in
        Adena; your recovery words never leave the wallet.
      </p>

      <section className="mt-10 flex flex-wrap items-center gap-3">
        {(["onyx", "mainnet"] as const).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => { setNetwork(n); setNameJob(null); }}
            aria-pressed={network === n}
            className={`rounded-full px-5 py-2.5 text-sm font-semibold ring-1 transition ${
              network === n ? "bg-mint text-void ring-mint" : "text-mist/80 ring-mist/20 hover:ring-mist/50"
            }`}
          >
            {NETWORKS[n].label}
          </button>
        ))}
        <span className="mx-2 h-6 w-px bg-mist/15" aria-hidden />
        {account ? (
          <span className="font-mono text-sm text-mist/80">
            {shortAddress(account.address)} · {account.chainId}
          </span>
        ) : (
          <button type="button" onClick={connect} className="rounded-full px-5 py-2.5 text-sm font-semibold ring-1 ring-mist/25 hover:ring-mint">
            Connect Adena
          </button>
        )}
      </section>
      {walletError ? <p className="mt-3 text-sm text-coral">{walletError}</p> : null}

      {nymName ? (
        <section className="mt-8 rounded-2xl px-5 py-5 ring-1 ring-mist/15">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <h2 className="font-display text-xl font-bold">Step 1 · Register the username</h2>
            <NameChip status={nameStatus} />
          </div>
          {nameStatus?.state === "owned" ? (
            <p className={`mt-2 text-sm ${nameMismatch ? "text-coral" : "text-mist/70"}`}>
              <span className="font-mono text-mist">{nymName}</span> belongs to{" "}
              <span className="font-mono">{shortAddress(nameStatus.owner)}</span> on {net.label}.{" "}
              {nameMismatch
                ? "That isn't the wallet Adena has connected: switch Adena to that account, then reload this page."
                : "Nothing to do here: the packages below publish under it."}
            </p>
          ) : (
            <>
              <p className="mt-2 text-sm text-mist/70">
                The packages publish under <span className="font-mono text-mist">{nymName}</span>, so your wallet must own that name on{" "}
                {net.label} first. Free; Adena only asks for a tiny network fee.
                {nameStatus?.state === "unknown"
                  ? " The network didn't answer the check just now: if you registered the name already, go straight to the next step."
                  : ""}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {nameStatus?.state === "unknown" && nameJob?.state !== "waiting" ? (
                  // No answer isn't "not registered": offer a re-check first, registering second.
                  <>
                    <button
                      type="button"
                      onClick={() => setRound((r) => r + 1)}
                      className="rounded-full bg-mint px-5 py-2.5 text-sm font-semibold text-void"
                    >
                      Check again
                    </button>
                    <button
                      type="button"
                      onClick={registerName}
                      className="text-sm text-mist/60 underline underline-offset-4 hover:text-mist"
                    >
                      Register anyway
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={registerName}
                    disabled={!nameStatus || nameJob?.state === "waiting"}
                    className="rounded-full bg-mint px-5 py-2.5 text-sm font-semibold text-void disabled:opacity-60"
                  >
                    {nameJob?.state === "waiting"
                      ? "Waiting for Adena…"
                      : !nameStatus
                        ? "Checking the name…"
                        : `Register ${nymName} on ${net.label}`}
                  </button>
                )}
                {nameJob?.state === "done" ? (
                  <span className="text-sm text-mint">Registered. Tx {nameJob.hash.slice(0, 10)}…</span>
                ) : null}
              </div>
              {nameJob?.state === "failed" ? <p className="mt-3 text-sm text-coral">{nameJob.message}</p> : null}
            </>
          )}
        </section>
      ) : null}

      {network === "mainnet" ? (
        <p className="mt-6 rounded-2xl bg-coral/10 px-5 py-4 text-sm text-mist/85 ring-1 ring-coral/40">
          Mainnet paths are permanent and can&rsquo;t be edited. Publish here only the final, tested version, from the same wallet
          that published on the testnet.
        </p>
      ) : null}

      <p className="mt-8 max-w-2xl text-sm leading-relaxed text-mist/60">
        Both gno.land networks hold every new package until one of their package approvers switches it on. A step shows{" "}
        <span className="text-peach">Waiting for approval</span> once it&apos;s submitted, and the next step unlocks straight away.
      </p>

      <ol className="mt-6 space-y-4">
        {packages.map((pkg, i) => {
          const k = key(network, pkg.path);
          const st = status[k];
          const job = jobs[k];
          const before = i > 0 ? status[key(network, packages[i - 1].path)] : null;
          const blocked = before !== null && !submitted(before);
          const needsName = i === 0 && nameMissing;
          const live = st?.state === "live";
          return (
            <li key={pkg.path} className="rounded-3xl bg-mist/[0.04] p-6 ring-1 ring-mist/10">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-mist/50">Step {i + 1 + offset}</p>
                  <p className="mt-1 font-mono text-[15px] break-all">{pkg.path}</p>
                  <p className="mt-2 text-sm text-mist/60">
                    {pkg.files.length} files: {pkg.files.map((f) => f.name).join(", ")}
                  </p>
                </div>
                <StatusChip status={st} />
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4">
                {live ? (
                  <a
                    href={`${net.web}${pkg.path.replace(/^gno\.land/, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-mist px-5 py-2.5 text-sm font-semibold text-void"
                  >
                    Open on {net.label} ↗
                  </a>
                ) : st?.state === "pending" ? (
                  <p className="max-w-xl text-sm text-mist/70">
                    Submitted{st.height ? ` in block ${st.height.toLocaleString("en-US")}` : ""}. It goes live when a {net.label} approver
                    switches it on. Nothing to do here meanwhile.
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={blocked || needsName || st?.state !== "missing" || job?.state === "waiting"}
                    onClick={() => publish(pkg)}
                    className="rounded-full bg-mint px-5 py-2.5 text-sm font-semibold text-void transition disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {job?.state === "waiting" ? "Waiting for Adena…" : `Publish on ${net.label}`}
                  </button>
                )}
                {needsName ? (
                  <span className="text-sm text-mist/55">Finish step 1 first: this path needs the username.</span>
                ) : blocked ? (
                  <span className="text-sm text-mist/55">Publish step {i + offset} first: this one imports it.</span>
                ) : null}
              </div>

              {job?.state === "done" ? (
                <p className="mt-4 font-mono text-xs break-all text-mint">Sent. Transaction {job.hash}</p>
              ) : null}
              {job?.state === "failed" ? <p className="mt-4 text-sm text-coral">{job.message}</p> : null}
            </li>
          );
        })}
      </ol>

      <button type="button" onClick={() => setRound((r) => r + 1)} className="mt-6 text-sm text-mist/60 underline underline-offset-4 hover:text-mist">
        Check again
      </button>
    </main>
  );
}

function StatusChip({ status }: { status: Status | undefined }) {
  const [label, tone] = !status
    ? ["Checking…", "text-mist/60 ring-mist/20"]
    : status.state === "live"
      ? ["Live", "text-mint ring-mint/50"]
      : status.state === "pending"
        ? ["Waiting for approval", "text-peach ring-peach/50"]
      : status.state === "missing"
        ? ["Not published yet", "text-mist/80 ring-mist/25"]
        : [status.message, "text-coral ring-coral/40"];
  return <span className={`shrink-0 rounded-full px-3 py-1 font-mono text-xs ring-1 ${tone}`}>{label}</span>;
}

function NameChip({ status }: { status: NameStatus | undefined }) {
  const [label, tone] = !status
    ? ["Checking…", "text-mist/60 ring-mist/20"]
    : status.state === "owned"
      ? ["Registered", "text-mint ring-mint/50"]
      : status.state === "free"
        ? ["Not registered yet", "text-mist/80 ring-mist/25"]
        : ["Couldn't check", "text-coral ring-coral/40"];
  return <span className={`shrink-0 rounded-full px-3 py-1 font-mono text-xs ring-1 ${tone}`}>{label}</span>;
}
