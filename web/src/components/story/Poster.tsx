"use client";

import { useLayoutEffect, useRef, type Ref } from "react";
import { PixelSvg } from "@/components/PixelSvg";
import { Wordmark } from "@/components/Wordmark";
import { appName, gnolandDay } from "@/lib/gnoland";
import type { Persona } from "@/lib/persona";
import { GLYPHS } from "@/lib/pixels";
import { dayIntensity, type WrappedStats } from "@/lib/stats";
import { daysInWindow, fmt, hourLabel, plural, whoLabel } from "@/lib/story";
import { ActivityGrid } from "./ActivityGrid";

interface Cell {
  label: string;
  value: string;
}

function cellsFor(s: WrappedStats, peak: number | null): Cell[] {
  const firstDay = s.firstMove ? gnolandDay(s.firstMove.time) : null;
  const cells: Cell[] = [
    { label: "Transactions", value: fmt(s.txCount) },
    { label: "First move", value: firstDay === null ? "—" : firstDay < 0 ? "Pre-launch" : `Day ${firstDay}` },
  ];
  if (s.packages.length > 0) {
    cells.push({ label: "Packages", value: fmt(s.packages.length) });
    cells.push({ label: "Lines of Gno", value: fmt(s.linesOfGno) });
  } else {
    cells.push({ label: "Realms used", value: fmt(s.appsUsed) });
    cells.push({ label: "Active days", value: fmt(daysInWindow(s.activeDays).length) });
  }
  cells.push(
    s.topApps[0]
      ? { label: "Top realm", value: appName(s.topApps[0].path, true) }
      : { label: "Streak", value: `${s.longestStreak} days` },
  );
  cells.push({ label: "Peak hour", value: peak === null ? "—" : hourLabel(peak) });
  return cells;
}

/**
 * Text that shrinks until it fits its box, from `max` down to `min` (in cqw, like the rest
 * of the card), so a long realm name like "bubblerumble" shows in full instead of "bubbl…".
 * The box must not take its height from the text, or each fit would trigger another.
 */
function FitText({ text, max, min }: { text: string; max: number; min: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    let live = true;
    const fit = () => {
      if (!live) return;
      el.style.fontSize = `${max}cqw`;
      const over = el.scrollWidth / Math.max(1, el.clientWidth);
      if (over > 1) el.style.fontSize = `${Math.max(min, (max / over) * 0.97)}cqw`;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    // The display font can arrive after the first fit and change every width.
    void document.fonts?.ready.then(fit);
    return () => {
      live = false;
      watch.disconnect();
    };
  }, [text, max, min]);
  return (
    <span ref={ref} className="block w-full min-w-0 truncate" style={{ fontSize: `${max}cqw` }}>
      {text}
    </span>
  );
}

interface CardProps {
  stats: WrappedStats;
  persona: Persona;
  peak: number | null;
  today: number;
}

/**
 * The glass pass: wordmark, persona, six numbers and the 100-day grid. Sized in units of
 * its own width (cqw), so it looks the same in the story, on the start page and in the
 * saved image. `solid` swaps live background blur for a tinted glass that exports cleanly.
 */
export function Pass({ stats, persona, peak, today, solid = false, className = "" }: CardProps & { solid?: boolean; className?: string }) {
  const newcomer = stats.txCount < 3;
  const name = whoLabel(stats);
  const cells = cellsFor(stats, peak);

  return (
    <div className={`@container w-full ${className}`}>
      <div className={`glass ${solid ? "glass-solid" : ""} rounded-[9.5cqw] px-[6.6cqw] pt-[6.6cqw] pb-[5.4cqw] text-mist`}>
        <div className="flex items-start justify-between">
          <Wordmark className="text-[7.2cqw]" />
          <p className="text-right font-mono text-[3.1cqw] leading-[1.5] tracking-[0.12em] text-white/60">
            SEP 12 — DEC 21
            <br />
            2026
          </p>
        </div>

        <div className="mt-[7.8cqw] flex items-center gap-[4.8cqw]">
          <div
            className="grid size-[19.8cqw] shrink-0 place-items-center rounded-[6cqw] text-white"
            style={{
              background: "radial-gradient(120% 120% at 30% 18%, #d6fff3 0%, #45e4b5 42%, #0b8a67 100%)",
              boxShadow:
                "inset 0 1px 1px rgb(255 255 255 / 0.95), inset 0 -4px 10px rgb(0 60 45 / 0.5), 0 14px 30px -10px rgb(40 220 170 / 0.65)",
            }}
          >
            <PixelSvg rows={GLYPHS[persona.id]} gap={0.14} className="size-[12cqw] drop-shadow-[0_1px_2px_rgb(0_60_45/0.5)]" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[3.1cqw] tracking-[0.2em] text-white/55">PERSONA</p>
            <p className="mt-[1.5cqw] truncate font-display text-[8.4cqw] leading-none font-medium tracking-[-0.035em]">
              {persona.name}
            </p>
          </div>
        </div>

        {newcomer ? (
          <div className="mt-[6.6cqw] border-t border-white/10 pt-[5cqw]">
            <p className="font-mono text-[2.85cqw] tracking-[0.14em] text-white/50 uppercase">Chapter one</p>
            <p className="mt-[2cqw] font-display text-[10.5cqw] leading-[0.95] font-light tracking-[-0.045em]">
              Day {Math.min(Math.max(today, 0), 100)}.{" "}
              <span className="grad-word font-semibold">Story starts here.</span>
            </p>
            <p className="mt-[3cqw] text-[3.6cqw] leading-[1.4] text-white/65">
              {stats.txCount === 0
                ? "No moves yet. The first one can be the Day 100 badge."
                : stats.standing
                  ? `Address #${fmt(stats.standing.rank)} on mainnet. The next move can be the Day 100 badge.`
                  : `${stats.txCount} ${plural(stats.txCount, "transaction")} so far. The next one can be the Day 100 badge.`}
            </p>
          </div>
        ) : (
          <dl className="mt-[6.6cqw] grid grid-cols-3 border-t border-white/10">
            {cells.map((c, i) => (
              <div
                key={c.label}
                className={`min-w-0 border-b border-white/10 py-[3.9cqw] ${i % 3 ? "border-l pl-[4.2cqw]" : ""}`}
              >
                <dt className="truncate font-mono text-[2.85cqw] tracking-[0.14em] text-white/50 uppercase">{c.label}</dt>
                <dd className="mt-[1.8cqw] flex h-[6.6cqw] items-end font-display leading-none tracking-[-0.03em]">
                  <FitText text={c.value} max={6.6} min={3.4} />
                </dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-[5.4cqw] flex items-end justify-between gap-[4cqw]">
          <ActivityGrid
            activeDays={stats.activeDays}
            intensity={dayIntensity(stats)}
            today={today}
            gap="0.75cqw"
            still
            mini
            className="w-[27.7cqw] shrink-0"
          />
          <div className="min-w-0 text-right font-mono text-[3.6cqw] leading-[1.5]">
            <p className="truncate font-medium">{name}</p>
            <p className="text-[3.1cqw] text-white/50">first 100 days on gno.land</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The shareable image (4:5): the pass floating over its own lights and glass orbs.
 * Everything is drawn inside, so it saves as a 1080x1350 PNG exactly as it looks.
 */
export function Poster({ ref, ...props }: CardProps & { ref?: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      className="@container relative aspect-[4/5] w-full overflow-hidden"
      style={{
        background: [
          "radial-gradient(50% 30% at 100% 28%, rgb(30 222 168 / 0.42), transparent 72%)",
          "radial-gradient(55% 34% at 0% 80%, rgb(122 94 255 / 0.5), transparent 72%)",
          "radial-gradient(40% 24% at 50% 102%, rgb(255 166 136 / 0.14), transparent 70%)",
          "radial-gradient(120% 80% at 50% 45%, #041310 0%, #02070a 72%)",
        ].join(","),
      }}
    >
      <div aria-hidden className="orb orb-violet absolute top-[3%] right-[-5%] size-[24cqw] text-[2.4cqw]" />
      <div className="absolute inset-x-[9%] top-1/2 -translate-y-1/2">
        <Pass {...props} solid />
      </div>
      <div aria-hidden className="orb orb-mint absolute bottom-[4%] left-[-4%] size-[22cqw] text-[2.2cqw]" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 mix-blend-overlay"
        style={{ backgroundImage: "var(--noise)", backgroundSize: "240px", opacity: 0.2 }}
      />
    </div>
  );
}
