"use client";

import { motion, useReducedMotion } from "motion/react";
import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { GlassHundred } from "@/components/glass/GlassHundred";
import { CountUp, Reveal, Words } from "@/components/Motion";
import { PixelSvg } from "@/components/PixelSvg";
import { claimBadge, suggestedVote } from "@/lib/claim";
import { appName, gnolandDay, shortAddress, shortPath } from "@/lib/gnoland";
import type { Persona } from "@/lib/persona";
import { GLYPHS } from "@/lib/pixels";
import { dayIntensity, type WrappedStats } from "@/lib/stats";
import {
  appLabel,
  chainAgeLine,
  compact,
  daysInWindow,
  firstMoveLine,
  fmt,
  formatDate,
  hourLabel,
  hourLine,
  moveLine,
  NETWORK_LONG,
  NETWORK_SHORT,
  networkSplit,
  personaReason,
  plural,
  printedPages,
  shareText,
  shortDate,
} from "@/lib/story";
import { ActivityGrid } from "./ActivityGrid";
import { CodeCard } from "./CodeCard";
import { HourClock } from "./HourClock";
import { Pass, Poster } from "./Poster";
import type { SlideControls, SlideDef } from "./StoryPlayer";

export interface StoryContext {
  stats: WrappedStats;
  persona: Persona;
  /** gno.land's age today, in days. */
  today: number;
  /** Busiest hour in the viewer's time zone. */
  peak: number | null;
  localHist: number[];
  notify: (message: string) => void;
}

const u = (n: number) => `calc(var(--u) * ${n})`;

/** Mega numbers shrink as they get longer, so 12,345 (or "#1,203") still fits on one line. */
function megaSize(value: number | string): CSSProperties {
  const len = (typeof value === "number" ? fmt(value) : value).length;
  const size = len <= 3 ? 38 : len <= 4 ? 30 : len <= 5 ? 25 : len <= 6 ? 21 : 17;
  return { fontSize: u(size) };
}

const Slide = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`flex h-full flex-col px-[calc(var(--u)*6)] pt-[calc(var(--u)*27)] pb-[calc(var(--u)*7)] ${className}`}>{children}</div>
);

function Kicker({ children, live = false }: { children: ReactNode; live?: boolean }) {
  return (
    <Reveal delay={0.1} y={10}>
      <span className="t-kicker inline-flex items-center gap-[calc(var(--u)*2.3)]">
        {live ? <span className="live-dot" aria-hidden /> : null}
        {children}
      </span>
    </Reveal>
  );
}

/** Glass panels rise out of depth. */
function Rise({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 26, rotateX: -24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      transition={{ delay, duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformPerspective: 900 }}
    >
      {children}
    </motion.div>
  );
}

/** A number and its label, stacked, for the column beside a grid. */
function SideStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="min-w-0">
      <b className="block font-display text-[calc(var(--u)*5.8)] leading-none font-normal tracking-[-0.03em] whitespace-nowrap">{value}</b>
      <span className="t-meta mt-[calc(var(--u)*1.2)] block text-[calc(var(--u)*2.7)] leading-tight">{label}</span>
    </div>
  );
}

/** A 100-day grid with a column of numbers beside it. Fits a 9:16 frame with room to spare. */
function GridPanel({ grid, stats, caption, delay }: { grid: ReactNode; stats: { value: string; label: string }[]; caption: string; delay: number }) {
  return (
    <Rise delay={delay} className="mt-auto">
      <div className="glass rounded-[calc(var(--u)*7)] p-[calc(var(--u)*4)]">
        <div className="flex items-stretch gap-[calc(var(--u)*3.6)]">
          <div className="w-[calc(var(--u)*54)] shrink-0">{grid}</div>
          <div className="flex min-w-0 flex-1 flex-col justify-between py-[calc(var(--u)*0.6)]">
            {stats.map((f, i) => (
              <Reveal key={f.label} delay={delay + 0.5 + i * 0.12} y={8}>
                <SideStat value={f.value} label={f.label} />
              </Reveal>
            ))}
          </div>
        </div>
        <p className="t-meta mt-[calc(var(--u)*3)] text-[calc(var(--u)*2.55)]">{caption}</p>
      </div>
    </Rise>
  );
}

const dayDates = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const dateOfDay = (d: number) => dayDates.format(new Date(Date.UTC(2026, 8, 12 + d)));

/**
 * For someone with only a few active days, a 100-key grid with one lit key says "you've
 * barely started". This says the true thing better: these are your first steps.
 */
function FirstSteps({ days, today, delay }: { days: number[]; today: number; delay: number }) {
  const left = Math.max(0, 100 - today);
  return (
    <Rise delay={delay} className="mt-auto">
      <div className="glass rounded-[calc(var(--u)*7)] p-[calc(var(--u)*5)]">
        <p className="t-meta text-[calc(var(--u)*2.8)]">{days.length === 1 ? "Your first day on gno.land" : "Your first days on gno.land"}</p>
        <div className="mt-[calc(var(--u)*3)] flex gap-[calc(var(--u)*2.4)]">
          {days.map((d, i) => (
            <Reveal key={d} delay={delay + 0.35 + i * 0.15} y={10} className="flex-1">
              <div
                className="rounded-[calc(var(--u)*4.4)] border border-white/15 px-[calc(var(--u)*3.4)] py-[calc(var(--u)*3)]"
                style={{ background: "linear-gradient(150deg, rgb(94 242 194 / 0.22), rgb(94 242 194 / 0.05) 60%, rgb(140 120 255 / 0.12))" }}
              >
                <p className="font-display text-[calc(var(--u)*7.4)] leading-none font-medium tracking-[-0.03em] text-white">Day {d}</p>
                <p className="t-meta mt-[calc(var(--u)*1.4)] text-[calc(var(--u)*2.6)]">{dateOfDay(d)}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="t-lead mt-[calc(var(--u)*3.6)] text-[calc(var(--u)*3.6)]">
          Your streak starts here.{left > 0 ? ` ${left} ${left === 1 ? "day" : "days"} until Day 100.` : ""}
        </p>
      </div>
    </Rise>
  );
}

/* ---------- 1. Intro ---------- */

function IntroSlide({ ctx }: { ctx: StoryContext }) {
  return (
    <div className="relative h-full">
      <GlassHundred variant="slide" />
      <div className="absolute inset-x-0 bottom-0 px-[calc(var(--u)*6.7)] pb-[calc(var(--u)*8)]">
        <Reveal delay={0.5} y={10}>
          <p className="t-kicker">Sep 12 → Dec 21 · 2026</p>
        </Reveal>
        <h1 className="t-display mt-[calc(var(--u)*3.6)] text-[calc(var(--u)*14.4)]">
          <Words text="Your first" delay={0.7} as="span" />{" "}
          <span className="grad-word font-semibold">
            <Words text="100 days" delay={0.85} as="span" />
          </span>{" "}
          <Words text="on gno.land." delay={1} as="span" />
        </h1>
        <Reveal delay={1.45}>
          <p className="t-body mt-[calc(var(--u)*3.6)] max-w-[86%] text-white/70">{chainAgeLine(ctx.today, ctx.stats.txCount > 0)}</p>
        </Reveal>
        <Reveal delay={1.8} y={12}>
          <div aria-hidden className="btn btn-ghost mt-[calc(var(--u)*6)] w-full">
            <span className="text-[0.8em]">▶</span> Tap to begin
          </div>
        </Reveal>
      </div>
    </div>
  );
}

/* ---------- 2. First move ---------- */

function FirstMoveSlide({ ctx }: { ctx: StoryContext }) {
  const reduce = useReducedMotion();
  const move = ctx.stats.firstMove!;
  const day = gnolandDay(move.time);
  const pct = Math.min(100, Math.max(0, day));
  return (
    <Slide>
      <Kicker>Your first move</Kicker>
      <div className="mt-[calc(var(--u)*6)] flex items-baseline gap-[calc(var(--u)*3)]">
        {day < 0 ? (
          <Words text="Before launch" className="t-hero grad-word" delay={0.25} />
        ) : (
          <>
            <Reveal delay={0.2} y={10}>
              <span className="t-title text-white/80">Day</span>
            </Reveal>
            <CountUp value={day} className="t-mega" delay={0.3} duration={1.4} />
          </>
        )}
      </div>

      <Words text={firstMoveLine(day)} className="t-lead mt-[calc(var(--u)*5)] max-w-[94%]" delay={1.3} stagger={0.04} />

      <Rise delay={0.9} className="mt-auto">
        <div className="glass rounded-[calc(var(--u)*7)] px-[calc(var(--u)*5)] pt-[calc(var(--u)*5)] pb-[calc(var(--u)*5.5)]">
          <p className="t-title">{formatDate(move.time)}</p>
          <p className="t-meta mt-[calc(var(--u)*1.8)]">
            Block {fmt(move.height)} · {NETWORK_LONG[move.network]}
          </p>
          <div className="relative mt-[calc(var(--u)*7)] h-[calc(var(--u)*1.6)] rounded-full bg-white/10">
            <motion.div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-mint-deep/40 to-mint"
              initial={{ width: "0%" }}
              animate={{ width: `${pct}%` }}
              transition={{ delay: reduce ? 0 : 1.2, duration: reduce ? 0 : 1.3, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.span
              className="absolute top-1/2 size-[calc(var(--u)*5)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_calc(var(--u)*1.4)_rgb(94_242_194/0.3),0_0_calc(var(--u)*6)_rgb(94_242_194/0.9)]"
              initial={{ left: "0%" }}
              animate={{ left: `${pct}%` }}
              transition={{ delay: reduce ? 0 : 1.2, duration: reduce ? 0 : 1.3, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <div className="t-meta mt-[calc(var(--u)*3)] flex justify-between text-[calc(var(--u)*2.6)]">
            <span>DAY 0 · SEP 12</span>
            <span>DAY 100 · DEC 21</span>
          </div>
        </div>
      </Rise>

    </Slide>
  );
}

function NoMovesSlide() {
  const reduce = useReducedMotion();
  return (
    <Slide>
      <Kicker>Your first move</Kicker>
      <div className="mt-[calc(var(--u)*10)] flex items-end gap-[calc(var(--u)*3)]">
        <Words text="Not yet." className="t-hero grad-word text-[calc(var(--u)*24)]" delay={0.3} />
        <span
          aria-hidden
          className="mb-[calc(var(--u)*2.6)] block h-[calc(var(--u)*16)] w-[calc(var(--u)*3.2)] rounded-full bg-mint shadow-[0_0_calc(var(--u)*5)_rgb(94_242_194/0.9)]"
          style={reduce ? undefined : { animation: "blink 1.1s steps(1) infinite" }}
        />
      </div>
      <Rise delay={0.9} className="mt-auto">
        <div className="glass rounded-[calc(var(--u)*7)] p-[calc(var(--u)*5.5)]">
          <p className="t-lead">This address has no transactions on gno.land mainnet or the Onyx testnet yet.</p>
          <p className="t-body mt-[calc(var(--u)*4)] text-white/65">
            Every name on gno.land started with one. Yours could be the Day 100 badge.
          </p>
        </div>
      </Rise>
    </Slide>
  );
}

/* ---------- 3. Transactions ---------- */

function TransactionsSlide({ ctx }: { ctx: StoryContext }) {
  const s = ctx.stats;
  const active = daysInWindow(s.activeDays).length;
  const third =
    s.percentile !== null && s.percentile >= 50
      ? { value: `Top ${Math.max(1, 100 - s.percentile)}%`, label: "on mainnet" }
      : { value: fmt(s.appsUsed), label: `${plural(s.appsUsed, "realm")} used` };
  return (
    <Slide>
      <Kicker live>Transactions</Kicker>
      <CountUp value={s.txCount} className="t-mega mt-[calc(var(--u)*3)] -ml-[calc(var(--u)*1.5)] block" style={megaSize(s.txCount)} delay={0.25} />
      <Reveal delay={0.7}>
        <p className="t-lead mt-[calc(var(--u)*3)]">signed in your first 100 days</p>
        <p className="t-meta mt-[calc(var(--u)*2)]">{networkSplit(s)}</p>
      </Reveal>
      {active > 0 && active <= 3 ? (
        // Just starting: show the days themselves, not a nearly empty grid.
        <FirstSteps days={daysInWindow(s.activeDays).slice(0, 3)} today={ctx.today} delay={0.85} />
      ) : (
        <GridPanel
          delay={0.85}
          grid={<ActivityGrid activeDays={s.activeDays} intensity={dayIntensity(s)} today={ctx.today} gap={u(1.1)} delay={1.1} />}
          stats={[{ value: fmt(active), label: plural(active, "active day") }, { value: `${s.longestStreak}`, label: "day streak" }, third]}
          caption="Sep 12 → Dec 21 · 1 key = 1 day · brighter = busier"
        />
      )}
    </Slide>
  );
}

/* ---------- 3b. Short stories: every move ---------- */

function MoveIcon({ kind, named, big = false }: { kind: string; named: boolean; big?: boolean }) {
  const glyph = named ? "@" : kind === "deploy" ? "{}" : kind === "send" ? "→" : kind === "run" ? "▸" : "ƒ";
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center font-mono font-semibold text-[#03261c] ${
        big
          ? "size-[calc(var(--u)*15)] rounded-[calc(var(--u)*4.4)] text-[calc(var(--u)*7)]"
          : "size-[calc(var(--u)*9)] rounded-[calc(var(--u)*2.8)] text-[calc(var(--u)*4)]"
      }`}
      style={{
        background: "radial-gradient(120% 120% at 30% 18%, #e6fff7 0%, #6cf0c8 45%, #0f9a74 100%)",
        boxShadow: "inset 0 1px 1px rgb(255 255 255 / 0.9), inset 0 -2px 5px rgb(0 0 0 / 0.25)",
      }}
    >
      {glyph}
    </span>
  );
}

function MovesSlide({ ctx }: { ctx: StoryContext }) {
  const s = ctx.stats;
  const moves = (s.moves ?? []).slice(0, 4);
  return (
    <Slide>
      <Kicker live>Your moves</Kicker>
      <div className="mt-[calc(var(--u)*3)] flex items-baseline gap-[calc(var(--u)*3.5)]">
        <CountUp value={s.txCount} className="t-mega" delay={0.25} duration={1} />
        <Reveal delay={0.5} y={10}>
          <span className="t-title">{plural(s.txCount, "transaction")}</span>
        </Reveal>
      </div>
      <Words
        text={s.txCount === 1 ? "The first one is the hardest. You've already done it." : "Every one of them, in order."}
        className="t-lead mt-[calc(var(--u)*4)] max-w-[94%]"
        delay={0.9}
        stagger={0.04}
      />
      {moves.length === 1 ? (
        <MoveTicket move={moves[0]} />
      ) : (
        <ul className="mt-auto flex flex-col gap-[calc(var(--u)*2.4)]">
          {moves.map((m, i) => {
            const line = moveLine(m);
            return (
              <Rise key={`${m.time}-${i}`} delay={1.2 + i * 0.14}>
                <li className="glass flex items-center gap-[calc(var(--u)*3.4)] rounded-[calc(var(--u)*5)] py-[calc(var(--u)*2.8)] pr-[calc(var(--u)*4)] pl-[calc(var(--u)*2.8)]">
                  <MoveIcon kind={m.kind} named={Boolean(m.arg)} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate py-[0.08em] font-display text-[calc(var(--u)*4.4)] leading-[1.2]">{line.title}</span>
                    <span className="mt-[calc(var(--u)*0.6)] block truncate py-[0.08em] font-mono text-[calc(var(--u)*2.9)] leading-[1.25] text-white/60">
                      {line.detail}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-mono text-[calc(var(--u)*2.9)] text-white/80">{shortDate(m.time)}</span>
                    <span className="mt-[calc(var(--u)*0.8)] block font-mono text-[calc(var(--u)*2.4)] tracking-[0.08em] text-mint uppercase">
                      {NETWORK_SHORT[m.network]}
                    </span>
                  </span>
                </li>
              </Rise>
            );
          })}
        </ul>
      )}
    </Slide>
  );
}

/** One move, told big: what it was, what it was done to, and where it lives on the chain. */
function MoveTicket({ move }: { move: NonNullable<WrappedStats["moves"]>[number] }) {
  const line = moveLine(move);
  return (
    <Rise delay={1.1} className="mt-auto">
      <div className="glass rounded-[calc(var(--u)*7.5)] p-[calc(var(--u)*5.5)]">
        <div className="flex items-center gap-[calc(var(--u)*4)]">
          <MoveIcon kind={move.kind} named={Boolean(move.arg)} big />
          <div className="min-w-0">
            <p className="t-kicker">{move.height ? `Block ${fmt(move.height)}` : "Move #1"}</p>
            <p className="t-title mt-[calc(var(--u)*1.6)] py-[0.06em]">{line.title}</p>
          </div>
        </div>
        {line.detail ? (
          <p className="mt-[calc(var(--u)*4.6)] truncate rounded-[calc(var(--u)*3)] bg-white/[0.07] px-[calc(var(--u)*3.6)] py-[calc(var(--u)*2.6)] font-mono text-[calc(var(--u)*4)] leading-[1.3]">
            {line.detail}
          </p>
        ) : null}
        <div className="mt-[calc(var(--u)*4.6)] grid grid-cols-3 border-t border-white/10 pt-[calc(var(--u)*3.6)]">
          {[
            { label: "Day", value: `${gnolandDay(move.time)}` },
            { label: "Date", value: shortDate(move.time) },
            { label: "Network", value: NETWORK_SHORT[move.network] },
          ].map((f, i) => (
            <div key={f.label} className={i ? "border-l border-white/10 pl-[calc(var(--u)*3.4)]" : ""}>
              <p className="t-meta text-[calc(var(--u)*2.6)] uppercase">{f.label}</p>
              <p className="mt-[calc(var(--u)*1.2)] font-display text-[calc(var(--u)*5.4)] leading-none tracking-[-0.03em]">{f.value}</p>
            </div>
          ))}
        </div>
      </div>
    </Rise>
  );
}

/* ---------- 3c. You and gno.land ---------- */

function NetworkSlide({ ctx }: { ctx: StoryContext }) {
  const s = ctx.stats;
  const net = s.network!;
  const place = s.standing ?? null;
  const max = Math.max(1, ...net.days);
  const busy = new Map<number, number>();
  const days: number[] = [];
  net.days.forEach((n, d) => {
    if (n > 0) {
      days.push(d);
      busy.set(d, Math.max(0.12, Math.sqrt(n / max)));
    }
  });
  const firstDay = s.firstMove ? gnolandDay(s.firstMove.time) : null;
  const mark = firstDay !== null && firstDay >= 0 && firstDay < 100 ? firstDay : undefined;
  const rankSize = place ? megaSize(`#${fmt(place.rank)}`) : undefined;

  return (
    <Slide>
      <Kicker live>You &amp; gno.land</Kicker>
      {place ? (
        <>
          <div className="mt-[calc(var(--u)*3)] flex items-baseline">
            <span className="t-mega" style={rankSize}>
              #
            </span>
            <CountUp value={place.rank} className="t-mega" style={rankSize} delay={0.25} />
          </div>
          <Reveal delay={0.7}>
            <p className="t-lead mt-[calc(var(--u)*3)] max-w-[94%]">to arrive on mainnet, out of {fmt(place.of)} addresses.</p>
            <p className="t-meta mt-[calc(var(--u)*2)]">
              {place.earlierThan >= 1 ? `Earlier than ${place.earlierThan}% of everyone there.` : "One of the newest faces there. Welcome."}
            </p>
          </Reveal>
        </>
      ) : (
        <>
          <CountUp value={net.addresses} className="t-mega mt-[calc(var(--u)*3)] -ml-[calc(var(--u)*1)] block" style={megaSize(net.addresses)} delay={0.25} />
          <Reveal delay={0.7}>
            <p className="t-lead mt-[calc(var(--u)*3)] max-w-[94%]">addresses have made a move on gno.land mainnet.</p>
            <p className="t-meta mt-[calc(var(--u)*2)] max-w-[96%]">
              {s.txCount > 0 ? "Yours so far are on the Onyx testnet. One mainnet move puts you on this list." : "One move puts you on this list."}
            </p>
          </Reveal>
        </>
      )}
      <GridPanel
        delay={0.9}
        grid={
          <ActivityGrid
            activeDays={days}
            intensity={busy}
            today={ctx.today}
            mark={mark}
            gap={u(1.1)}
            delay={1.15}
            label={`Mainnet activity on each of its first ${net.day + 1} days`}
          />
        }
        stats={[
          { value: compact(net.txs), label: "transactions" },
          { value: fmt(net.packages), label: plural(net.packages, "package") },
          { value: fmt(net.deployers), label: plural(net.deployers, "builder") },
        ]}
        caption={mark !== undefined ? `The whole network, day by day · ring = your first move` : "The whole network, day by day · brighter = busier"}
      />
    </Slide>
  );
}

/* ---------- 3d. Where gno.land hangs out ---------- */

function PopularAppsSlide({ ctx }: { ctx: StoryContext }) {
  const net = ctx.stats.network!;
  const apps = net.apps.slice(0, 5);
  const max = Math.max(1, ...apps.map((a) => a.callers));
  return (
    <Slide>
      <Kicker>Most-used apps</Kicker>
      <h2 className="t-display mt-[calc(var(--u)*3.6)] text-[calc(var(--u)*11)]">
        <Words text="Where gno.land" delay={0.25} as="span" />{" "}
        <span className="grad-word font-semibold">
          <Words text="hangs out" delay={0.4} as="span" />
        </span>
      </h2>
      <Reveal delay={0.8}>
        <p className="t-meta mt-[calc(var(--u)*3)]">By how many addresses used each one, Day 0 to Day {net.day}.</p>
      </Reveal>
      <Rise delay={0.95} className="mt-auto">
        <ol className="glass flex flex-col gap-[calc(var(--u)*3.4)] rounded-[calc(var(--u)*7)] px-[calc(var(--u)*5)] py-[calc(var(--u)*5)]">
          {apps.map((app, i) => (
            <li key={app.path}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex min-w-0 items-baseline gap-[calc(var(--u)*3)]">
                  <span className="t-meta">{String(i + 1).padStart(2, "0")}</span>
                  <span className="truncate py-[0.08em] font-display text-[calc(var(--u)*4.8)] leading-[1.2]">{appLabel(app.name)}</span>
                </span>
                <span className="t-meta shrink-0 text-white/80 tabular-nums">{fmt(app.callers)}</span>
              </div>
              <div className="mt-[calc(var(--u)*1.6)] h-[calc(var(--u)*1.5)] overflow-hidden rounded-full bg-white/8">
                <motion.div
                  className="h-full origin-left rounded-full"
                  style={{
                    width: `${Math.max(4, (app.callers / max) * 100)}%`,
                    background: i === 0 ? "linear-gradient(90deg, #12ad85, #8ff7d6)" : "linear-gradient(90deg, rgb(143 123 255 / 0.5), #b9a8ff)",
                    boxShadow: i === 0 ? "0 0 12px rgb(94 242 194 / 0.7)" : "0 0 10px rgb(143 123 255 / 0.5)",
                  }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 1.2 + i * 0.12, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </li>
          ))}
        </ol>
      </Rise>
      <Reveal delay={1.8}>
        <p className="t-meta mt-[calc(var(--u)*3.2)]">Your next move could be one of these. Addresses counted once per app.</p>
      </Reveal>
    </Slide>
  );
}

/* ---------- 4. Shipped ---------- */

function ShippedSlide({ ctx }: { ctx: StoryContext }) {
  const s = ctx.stats;
  const shown = s.packages.slice(0, 5);
  const more = s.packages.length - shown.length;
  return (
    <Slide>
      <Kicker>You shipped</Kicker>
      <div className="mt-[calc(var(--u)*3)] flex items-baseline gap-[calc(var(--u)*3.5)]">
        <CountUp value={s.packages.length} className="t-mega" delay={0.25} duration={1.2} />
        <Reveal delay={0.55} y={10}>
          <span className="t-title">{plural(s.packages.length, "package")}</span>
        </Reveal>
      </div>
      <Reveal delay={0.8}>
        <p className="t-meta mt-[calc(var(--u)*3)] max-w-[92%]">
          {fmt(s.deploys)} {plural(s.deploys, "deployment")} in total, counting every new version
        </p>
      </Reveal>
      <ul className="mt-auto flex flex-col gap-[calc(var(--u)*2.4)]">
        {shown.map((path, i) => {
          const pkg = path.includes("/p/");
          const version = path.match(/\/(v\d+)$/)?.[1];
          return (
            <Rise key={path} delay={1.05 + i * 0.12}>
              <li className="glass flex items-center gap-[calc(var(--u)*3.4)] rounded-[calc(var(--u)*5)] py-[calc(var(--u)*2.6)] pr-[calc(var(--u)*4)] pl-[calc(var(--u)*2.6)]">
                <span
                  aria-hidden
                  className="grid size-[calc(var(--u)*9)] shrink-0 place-items-center rounded-[calc(var(--u)*2.8)] font-mono text-[calc(var(--u)*4)] font-semibold"
                  style={{
                    color: pkg ? "#1a0f4d" : "#03261c",
                    background: pkg
                      ? "radial-gradient(120% 120% at 30% 18%, #f0ebff 0%, #a796ff 45%, #5b41d6 100%)"
                      : "radial-gradient(120% 120% at 30% 18%, #e6fff7 0%, #6cf0c8 45%, #0f9a74 100%)",
                    boxShadow: "inset 0 1px 1px rgb(255 255 255 / 0.9), inset 0 -2px 5px rgb(0 0 0 / 0.25)",
                  }}
                >
                  {pkg ? "p" : "r"}
                </span>
                <span className="min-w-0 flex-1 truncate font-mono text-[calc(var(--u)*3.4)]">
                  {shortPath(path).replace(/\/v\d+$/, "")}
                </span>
                {version ? (
                  <span className="shrink-0 rounded-full bg-white/10 px-[calc(var(--u)*2.2)] py-[calc(var(--u)*0.8)] font-mono text-[calc(var(--u)*2.6)] text-white/70">
                    {version}
                  </span>
                ) : null}
              </li>
            </Rise>
          );
        })}
        {more > 0 ? (
          <Reveal delay={1.2 + shown.length * 0.12} y={10}>
            <li className="t-meta px-[calc(var(--u)*3)] pt-1">+ {more} more</li>
          </Reveal>
        ) : null}
      </ul>
    </Slide>
  );
}

/* ---------- 5. Lines of Gno ---------- */

function LinesSlide({ ctx }: { ctx: StoryContext }) {
  const s = ctx.stats;
  const pages = printedPages(s.linesOfGno);
  return (
    <Slide>
      <Kicker>Lines of Gno</Kicker>
      <CountUp value={s.linesOfGno} className="t-mega mt-[calc(var(--u)*3)] -ml-[calc(var(--u)*1)] block" style={megaSize(s.linesOfGno)} delay={0.25} />
      <Reveal delay={0.7}>
        <p className="t-lead mt-[calc(var(--u)*3)] max-w-[94%]">
          lines written and deployed. That&apos;s about {fmt(pages)} printed {plural(pages, "page")}.
        </p>
      </Reveal>
      <div className="mt-auto">
        {s.codeSample ? (
          <Rise delay={0.95}>
            <p className="t-meta mb-[calc(var(--u)*2.6)]">A few of them:</p>
            <CodeCard sample={s.codeSample} delay={1.2} />
          </Rise>
        ) : null}
      </div>
    </Slide>
  );
}

/* ---------- 6. Top realm ---------- */

function AppsSlide({ ctx }: { ctx: StoryContext }) {
  const s = ctx.stats;
  const top = s.topApps[0];
  const max = top.calls;
  const name = appName(top.path);
  const nameSize = name.length <= 6 ? 21 : name.length <= 9 ? 16 : 12;
  return (
    <Slide>
      <Kicker>Your top realm</Kicker>
      <Words text={name} className="t-hero grad-word mt-[calc(var(--u)*4)] break-all font-normal" style={{ fontSize: u(nameSize) }} delay={0.25} />
      <Reveal delay={0.7}>
        <p className="t-meta mt-[calc(var(--u)*3)]">
          {shortPath(top.path)} · {fmt(top.calls)} {plural(top.calls, "call")}
        </p>
      </Reveal>
      <Rise delay={0.95} className="mt-auto">
        <ol className="glass flex flex-col gap-[calc(var(--u)*4.4)] rounded-[calc(var(--u)*7)] px-[calc(var(--u)*5)] py-[calc(var(--u)*5.5)]">
          {s.topApps.slice(0, 4).map((app, i) => (
            <li key={app.path}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex min-w-0 items-baseline gap-[calc(var(--u)*3)]">
                  <span className="t-meta">{String(i + 1).padStart(2, "0")}</span>
                  <span className="truncate font-display text-[calc(var(--u)*5)]">{appName(app.path)}</span>
                </span>
                <span className="t-meta shrink-0 text-white/80 tabular-nums">{fmt(app.calls)}</span>
              </div>
              <div className="mt-[calc(var(--u)*2)] h-[calc(var(--u)*1.8)] overflow-hidden rounded-full bg-white/8">
                <motion.div
                  className="h-full origin-left rounded-full"
                  style={{
                    width: `${Math.max(4, (app.calls / max) * 100)}%`,
                    background: i === 0 ? "linear-gradient(90deg, #12ad85, #8ff7d6)" : "linear-gradient(90deg, rgb(143 123 255 / 0.5), #b9a8ff)",
                    boxShadow: i === 0 ? "0 0 12px rgb(94 242 194 / 0.7)" : "0 0 10px rgb(143 123 255 / 0.5)",
                  }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 1.2 + i * 0.12, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </li>
          ))}
        </ol>
      </Rise>
      <Reveal delay={1.7}>
        <p className="t-meta mt-[calc(var(--u)*3.4)]">
          {s.appsUsed} different {plural(s.appsUsed, "realm")} called in total
        </p>
      </Reveal>
    </Slide>
  );
}

/* ---------- 7. Peak hour ---------- */

function HourSlide({ ctx }: { ctx: StoryContext }) {
  const peak = ctx.peak!;
  return (
    <Slide>
      <Kicker>When you show up</Kicker>
      <Words text={hourLabel(peak)} className="t-hero grad-word mt-[calc(var(--u)*4)] text-[calc(var(--u)*22)]" delay={0.25} />
      <Reveal delay={0.6}>
        <p className="t-meta mt-[calc(var(--u)*2.4)]">Your busiest hour, in your time zone.</p>
      </Reveal>
      <Rise delay={0.4} className="mx-auto my-auto w-[94%]">
        <HourClock peak={peak} className="w-full" />
      </Rise>
      <Words text={hourLine(peak)} className="t-lead max-w-[94%]" delay={1.4} stagger={0.04} />
    </Slide>
  );
}

/* ---------- 8. Persona ---------- */

function PersonaSlide({ ctx }: { ctx: StoryContext }) {
  const reduce = useReducedMotion();
  const p = ctx.persona;
  return (
    <Slide>
      <Kicker>You are</Kicker>
      <div className="my-auto flex justify-center" style={{ perspective: 900 }}>
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, rotateY: -200, scale: 0.55 }}
          animate={{ opacity: 1, rotateY: 0, scale: 1 }}
          transition={{ delay: 0.25, duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div
            className="relative grid size-[calc(var(--u)*50)] place-items-center overflow-hidden rounded-[calc(var(--u)*14)] text-white"
            style={{
              background: "radial-gradient(120% 120% at 30% 18%, #d6fff3 0%, #45e4b5 42%, #0b8a67 100%)",
              boxShadow:
                "inset 0 2px 2px rgb(255 255 255 / 0.95), inset 0 -10px 26px rgb(0 60 45 / 0.5), 0 calc(var(--u) * 10) calc(var(--u) * 20) calc(var(--u) * -6) rgb(40 220 170 / 0.65)",
              animation: reduce ? undefined : "float-y 6s ease-in-out 2s infinite",
            }}
          >
            <PixelSvg rows={GLYPHS[p.id]} gap={0.14} className="size-[calc(var(--u)*30)] drop-shadow-[0_2px_4px_rgb(0_60_45/0.55)]" />
            {!reduce ? (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                style={{ animation: "sheen 1.4s ease-in-out 1.6s 1 both" }}
              />
            ) : null}
          </div>
        </motion.div>
      </div>
      <Words text={p.name} className="t-hero font-normal" delay={1.2} />
      <Reveal delay={1.6}>
        <p className="t-lead mt-[calc(var(--u)*3.5)] max-w-[96%] text-white/80">{p.description}</p>
      </Reveal>
      <Reveal delay={2}>
        <p className="t-meta mt-[calc(var(--u)*4)]">Why: {personaReason(p, ctx.stats, ctx.peak)}</p>
      </Reveal>
    </Slide>
  );
}

/* ---------- 9. Your card ---------- */

/** The pass, tilting toward the pointer with a moving glare. */
function TiltPass({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const [tilt, setTilt] = useState({ x: 0, y: 0, gx: 30, gy: 10 });
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setTilt({ x: (0.5 - py) * 16, y: (px - 0.5) * 20, gx: px * 100, gy: py * 100 });
  };
  return (
    <div
      className="w-full"
      style={{ perspective: 1300 }}
      onPointerMove={onMove}
      onPointerLeave={() => setTilt({ x: 0, y: 0, gx: 30, gy: 10 })}
    >
      <motion.div
        initial={reduce ? { opacity: 0 } : { opacity: 0, rotateX: 40, rotateY: -30, y: 60, scale: 0.85 }}
        animate={{ opacity: 1, rotateX: 7 + tilt.x, rotateY: -11 + tilt.y, rotateZ: 1.2, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 18, mass: 0.8 }}
        className="relative"
        style={{ transformStyle: "preserve-3d" }}
      >
        {children}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[9.5cqw] mix-blend-overlay"
          style={{ background: `radial-gradient(40% 32% at ${tilt.gx}% ${tilt.gy}%, rgb(255 255 255 / 0.4), transparent 70%)` }}
        />
      </motion.div>
    </div>
  );
}

function SummarySlide({ ctx, controls }: { ctx: StoryContext; controls: SlideControls }) {
  const posterRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const s = ctx.stats;
  const slug = s.sample ? s.address : (s.name ?? shortAddress(s.address).replace("…", "-"));
  // The link carries the signed snapshot, so its preview on X, WhatsApp or Telegram shows this card.
  const linkWho = s.sample ? s.address : (s.name ?? s.address);
  const pageUrl =
    typeof window === "undefined" ? "" : `${window.location.origin}/u/${linkWho}${s.share ? `?s=${s.share}` : ""}`;
  const text = shareText(s, ctx.persona, ctx.today);
  const intent = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(pageUrl)}`;

  async function saveImage() {
    const node = posterRef.current;
    if (!node || saving) return;
    setSaving(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(node, { pixelRatio: 1080 / node.offsetWidth, cacheBust: true });
      const name = `day100-${slug}.png`;
      const touch = window.matchMedia("(pointer: coarse)").matches;
      if (touch && navigator.canShare) {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], name, { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text: `${text} ${pageUrl}` });
          return;
        }
      }
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = name;
      a.click();
      ctx.notify("Saved. Post it with #Day100.");
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") ctx.notify("Couldn't make the image. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function claim() {
    if (claiming) return;
    if (s.sample) {
      ctx.notify("This is a sample. Open your own story to claim your badge.");
      return;
    }
    setClaiming(true);
    const res = await claimBadge(suggestedVote(s) ?? "");
    setClaiming(false);
    if (res.ok) {
      setClaimed(true);
      ctx.notify("Badge claimed. You're on the Day 100 wall.");
    } else {
      if (res.alreadyClaimed) setClaimed(true);
      ctx.notify(res.message);
    }
  }

  return (
    <div className="flex h-full flex-col px-[calc(var(--u)*7)] pt-[calc(var(--u)*24)] pb-[calc(var(--u)*6)]">
      {/* The pass is about 1.33 times as tall as it is wide: cap its width so it always
          fits between the header and the buttons, even in a 9:16 frame on a laptop. */}
      <div className="mx-auto flex min-h-0 w-full max-w-[calc((100cqh-var(--u)*82)/1.36)] flex-1 items-center justify-center">
        <TiltPass>
          <Pass stats={s} persona={ctx.persona} peak={ctx.peak} today={ctx.today} />
        </TiltPass>
      </div>
      <div className="grid grid-cols-2 gap-[calc(var(--u)*2.6)] pt-[calc(var(--u)*5)]">
        <Reveal delay={0.6} y={10} className="col-span-2">
          <a className="btn btn-primary w-full" href={intent} target="_blank" rel="noopener noreferrer">
            <XLogo />
            Share on X
          </a>
        </Reveal>
        <Reveal delay={0.7} y={10}>
          <button type="button" className="btn btn-ghost w-full" onClick={saveImage} disabled={saving}>
            {saving ? "Saving…" : "Save image"}
          </button>
        </Reveal>
        <Reveal delay={0.8} y={10}>
          <button type="button" className="btn btn-ghost w-full" onClick={claim} disabled={claiming || claimed}>
            {claiming ? "Open Adena…" : claimed ? "Badge claimed ✓" : "Claim badge"}
          </button>
        </Reveal>
      </div>
      <Reveal delay={0.95} y={6} className="mt-[calc(var(--u)*2.4)] flex justify-center">
        <button type="button" onClick={controls.replay} className="t-meta inline-flex items-center gap-2 px-3 py-2 hover:text-white">
          <ReplayIcon />
          Replay
        </button>
      </Reveal>

      {/* The full-size share image, drawn off-screen and saved on demand. */}
      <div aria-hidden className="pointer-events-none fixed top-0 left-[-10000px] w-[540px]">
        <Poster ref={posterRef} stats={s} persona={ctx.persona} peak={ctx.peak} today={ctx.today} />
      </div>
    </div>
  );
}

function XLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-[calc(var(--u)*4)]" fill="currentColor">
      <path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.9-6.4L6.3 22H3.2l7.3-8.3L1 2h6.3l4.4 5.8L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" />
    </svg>
  );
}

function ReplayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-[calc(var(--u)*3.6)]" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  );
}

/* ---------- The running order ---------- */

export function buildSlides(ctx: StoryContext): SlideDef[] {
  const s = ctx.stats;
  /** A handful of transactions: tell each one instead of drawing a nearly empty grid. */
  const short = s.txCount > 0 && s.txCount < 5;
  const slides: SlideDef[] = [
    { id: "intro", label: "Your first 100 days", mood: "intro", duration: 6, render: () => <IntroSlide ctx={ctx} /> },
  ];

  if (s.firstMove) {
    slides.push({ id: "first", label: "Your first move", mood: "first", duration: 7, render: () => <FirstMoveSlide ctx={ctx} /> });
  } else {
    slides.push({ id: "first", label: "No moves yet", mood: "quiet", duration: 7, render: () => <NoMovesSlide /> });
  }
  if (short && (s.moves?.length ?? 0) > 0) {
    slides.push({ id: "moves", label: "Your moves", mood: "txs", duration: 7, render: () => <MovesSlide ctx={ctx} /> });
  } else if (s.txCount > 0) {
    slides.push({ id: "txs", label: "Transactions", mood: "txs", duration: 8, render: () => <TransactionsSlide ctx={ctx} /> });
  }
  if (s.packages.length > 0) {
    slides.push({ id: "shipped", label: "Packages shipped", mood: "shipped", duration: 7, render: () => <ShippedSlide ctx={ctx} /> });
  }
  if (s.linesOfGno > 0) {
    slides.push({ id: "lines", label: "Lines of Gno", mood: "lines", duration: 8, render: () => <LinesSlide ctx={ctx} /> });
  }
  if (!short && s.topApps.length > 0) {
    slides.push({ id: "apps", label: "Your top realm", mood: "apps", duration: 7, render: () => <AppsSlide ctx={ctx} /> });
  }
  if (!short && ctx.peak !== null && s.txCount >= 3) {
    slides.push({ id: "hour", label: "Your busiest hour", mood: "hour", duration: 7, render: () => <HourSlide ctx={ctx} /> });
  }
  if (s.network) {
    slides.push({ id: "network", label: "You and gno.land", mood: "lines", duration: 8, render: () => <NetworkSlide ctx={ctx} /> });
  }
  if ((short || s.txCount === 0) && (s.network?.apps.length ?? 0) > 0) {
    slides.push({ id: "popular", label: "Where gno.land hangs out", mood: "apps", duration: 8, render: () => <PopularAppsSlide ctx={ctx} /> });
  }
  slides.push({
    id: "persona",
    label: ctx.persona.name,
    mood: "persona",
    tint: ctx.persona.color,
    duration: 7.5,
    render: () => <PersonaSlide ctx={ctx} />,
  });
  slides.push({
    id: "summary",
    label: "Your Day 100 card",
    mood: "summary",
    duration: null,
    interactive: true,
    render: (controls) => <SummarySlide ctx={ctx} controls={controls} />,
  });
  return slides;
}
