"use client";

import Link from "next/link";
import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import { isAddress, shortAddress } from "@/lib/gnoland";
import { MY_ADDRESS_KEY } from "@/lib/me";
import type { WrappedStats } from "@/lib/stats";
import { compact, fmt } from "@/lib/story";
import { Story } from "./Story";
import { Backdrop } from "@/components/glass/Backdrop";
import { StoryStage } from "./StoryPlayer";


type Line =
  | { type: "resolved"; address: string; name: string | null }
  | { type: "name"; name: string }
  | { type: "progress"; read: number; total: number }
  | { type: "stats"; stats: WrappedStats }
  | { type: "error"; code: "unknown" | "chain"; message: string };

interface Live {
  address: string | null;
  name: string | null;
  read: number;
  total: number;
  stats: WrappedStats | null;
  error: { code: "unknown" | "chain"; message: string } | null;
}

const START: Live = { address: null, name: null, read: 0, total: 0, stats: null, error: null };
const CUT_OFF = "The connection dropped before your card was ready. Please try again.";

function apply(s: Live, line: Line): Live {
  switch (line.type) {
    case "resolved":
      return { ...s, address: line.address, name: line.name };
    case "name":
      return { ...s, name: line.name };
    case "progress":
      return { ...s, read: line.read, total: line.total };
    case "stats":
      return { ...s, stats: line.stats, name: line.stats.name ?? s.name, read: s.total || s.read };
    case "error":
      return { ...s, error: { code: line.code, message: line.message } };
  }
}

/** Streams /api/stats/<who>: who it is, how many blocks are read, then the card's numbers. */
function useLiveStats(who: string): Live {
  const [live, setLive] = useState<Live>(START);
  useEffect(() => {
    const ctrl = new AbortController();
    (async () => {
      let finished = false;
      try {
        // The time zone lets the server sign a share snapshot with the persona this viewer sees.
        const tz = -new Date().getTimezoneOffset() / 60;
        const res = await fetch(`/api/stats/${encodeURIComponent(who)}?tz=${tz}`, { signal: ctrl.signal, cache: "no-store" });
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          for (let nl = buffer.indexOf("\n"); nl >= 0; nl = buffer.indexOf("\n")) {
            const raw = buffer.slice(0, nl).trim();
            buffer = buffer.slice(nl + 1);
            if (!raw) continue;
            const line = JSON.parse(raw) as Line;
            if (line.type === "stats" || line.type === "error") finished = true;
            setLive((s) => apply(s, line));
          }
        }
      } catch {
        if (ctrl.signal.aborted) return;
      }
      if (!finished && !ctrl.signal.aborted) {
        setLive((s) => ({ ...s, error: { code: "chain", message: CUT_OFF } }));
      }
    })();
    return () => ctrl.abort();
  }, [who]);
  return live;
}

/**
 * A real address's story: a loading screen that shows the blocks actually being read,
 * then the story itself. `who` is a g1 address or a username.
 */
export function LiveStory({ who }: { who: string }) {
  const [attempt, setAttempt] = useState(0);
  return <LiveAttempt key={attempt} who={who} onRetry={() => setAttempt((n) => n + 1)} />;
}

function LiveAttempt({ who, onRetry }: { who: string; onRetry: () => void }) {
  const live = useLiveStats(who);
  const [shown, setShown] = useState(false);
  const [mine] = useState(() => {
    try {
      return sessionStorage.getItem(MY_ADDRESS_KEY);
    } catch {
      return null;
    }
  });

  // Let the counter land on the final number before the story starts.
  useEffect(() => {
    if (!live.stats) return;
    const t = setTimeout(() => setShown(true), 650);
    return () => clearTimeout(t);
  }, [live.stats]);

  if (live.error) return <Problem error={live.error} onRetry={onRetry} />;
  if (live.stats && shown) return <Story stats={live.stats} />;

  const address = live.address ?? (isAddress(who) ? who : null);
  const isMine = mine !== null && mine === address;
  const label = live.name ? `@${live.name}` : address ? shortAddress(address) : who;
  return <Reading mine={isMine} label={label} read={live.read} total={live.total} done={live.stats !== null} />;
}

/** A number that glides to each new value instead of jumping. */
function Counter({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const spring = useSpring(0, reduce ? { duration: 0 } : { stiffness: 55, damping: 18 });
  const text = useTransform(spring, (v) => fmt(Math.round(v)));
  useEffect(() => {
    spring.set(value);
  }, [spring, value]);
  return <motion.span>{text}</motion.span>;
}

function Reading({ mine, label, read, total, done }: { mine: boolean; label: string; read: number; total: number; done: boolean }) {
  const share = total > 0 ? Math.min(1, read / total) : 0;
  const stage = done
    ? "Done. Here it comes."
    : total === 0
      ? "Finding the latest blocks…"
      : read >= total
        ? "Counting your lines of Gno…"
        : "Reading every block on mainnet and the Onyx testnet…";
  return (
    <StoryStage mood="intro">
      <div className="story-frame" role="status" aria-live="polite">
        <Backdrop mood="intro" />
        <div className="relative flex h-full flex-col justify-between px-[calc(var(--u)*6.5)] pt-[calc(var(--u)*16)] pb-[calc(var(--u)*11)]">
          <div>
            <p className="t-kicker inline-flex items-center gap-[calc(var(--u)*2.3)]">
              <span className="live-dot" aria-hidden />
              {done ? "Ready" : "Reading the chain"}
            </p>
            <p className="t-display mt-[calc(var(--u)*4)]">
              {done ? (
                <>
                  {mine ? "Your" : "The"} <b className="grad-word">100 days</b> are ready.
                </>
              ) : mine ? (
                <>
                  Reading your <b className="grad-word">first 100 days</b>…
                </>
              ) : (
                <>
                  Reading the <b className="grad-word">first 100 days</b> of
                </>
              )}
            </p>
            {!mine ? (
              <div className="glass mt-[calc(var(--u)*5)] inline-flex h-[calc(var(--u)*11)] max-w-full items-center gap-[calc(var(--u)*2.6)] rounded-full pr-[calc(var(--u)*4.4)] pl-[calc(var(--u)*1.4)]">
                <span className="orb orb-mint size-[calc(var(--u)*8)] shrink-0 text-[calc(var(--u)*0.8)]" aria-hidden />
                <span className="min-w-0 truncate py-[0.12em] font-mono text-[calc(var(--u)*4.2)] leading-[1.3]">{label}</span>
              </div>
            ) : null}
          </div>

          <div className="glass rounded-[calc(var(--u)*7.7)] px-[calc(var(--u)*5.5)] pt-[calc(var(--u)*5)] pb-[calc(var(--u)*5.5)]">
            <p className="t-mega text-[calc(var(--u)*24)] tabular-nums" aria-hidden>
              <Counter value={Math.floor(share * 100)} />
              <span className="ml-[0.04em] text-[0.45em]">%</span>
            </p>
            <p className="t-lead mt-[calc(var(--u)*3)] text-white/75">{stage}</p>
            <div className="mt-[calc(var(--u)*6)] h-[calc(var(--u)*1.8)] overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full rounded-full"
                style={{ background: "linear-gradient(90deg, #12ad85, #8ff7d6)", boxShadow: "0 0 14px rgb(94 242 194 / 0.8)" }}
                initial={{ width: "0%" }}
                animate={{ width: `${Math.max(share, total > 0 ? 0.02 : 0) * 100}%` }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
            <p className="t-meta mt-[calc(var(--u)*4)]">
              {total > 0 ? `${compact(read)} of ${compact(total)} blocks read. ` : ""}Public chain data only, nothing to sign.
            </p>
          </div>
        </div>
      </div>
    </StoryStage>
  );
}

function Problem({ error, onRetry }: { error: NonNullable<Live["error"]>; onRetry: () => void }) {
  const unknown = error.code === "unknown";
  return (
    <StoryStage mood="alert">
      <motion.div className="story-frame" initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="alert">
        <Backdrop mood="alert" />
        <div className="relative flex h-full flex-col justify-end px-[calc(var(--u)*6.5)] pb-[calc(var(--u)*11)]">
          <div className="glass rounded-[calc(var(--u)*7.7)] p-[calc(var(--u)*6)]">
            <p className="t-kicker text-peach">{unknown ? "Not found" : "The chain is busy"}</p>
            <p className="t-display mt-[calc(var(--u)*3.5)]">{unknown ? "We couldn't find that one." : "Give it a minute."}</p>
            <p className="t-body mt-[calc(var(--u)*3.5)] text-white/70">{error.message}</p>
          </div>
          <div className="mt-[calc(var(--u)*4)] grid gap-[calc(var(--u)*2.6)]">
            {unknown ? (
              <Link href="/" className="btn btn-primary">
                Try another address
              </Link>
            ) : (
              <button type="button" onClick={onRetry} className="btn btn-primary">
                Try again
              </button>
            )}
            <Link href="/u/sample-architect" className="btn btn-ghost">
              See a sample
            </Link>
          </div>
        </div>
      </motion.div>
    </StoryStage>
  );
}
