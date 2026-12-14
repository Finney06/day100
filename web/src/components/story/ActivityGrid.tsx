"use client";

import { useReducedMotion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { daysInWindow } from "@/lib/story";

/**
 * gno.land's first 100 days as a 10x10 grid of glass keys, Sep 12 (Day 0) to Dec 20
 * (Day 99). Days this address was active light up mint, brighter on busier days; days
 * still to come are outlined; today wears a white ring.
 *
 * For a newcomer, `ghost` fills the days they weren't there with the whole network's
 * activity in faint violet, and `callout` pins a tag to their first day, so the grid tells
 * "this is the chain you just joined" instead of looking empty.
 */
export function ActivityGrid({
  activeDays,
  intensity,
  today,
  mark,
  label,
  ghost,
  callout,
  gap,
  delay = 0.4,
  still = false,
  mini = false,
  className = "",
}: {
  activeDays: number[];
  /** Day -> 0..1 busyness. Without it every active day glows the same. */
  intensity?: Map<number, number>;
  today: number;
  /** A day to ring, such as the viewer's first move on the whole-network grid. */
  mark?: number;
  /** Read out instead of the default "Active on N of …" description. */
  label?: string;
  /** The whole network's transactions per day, drawn faintly on the days this address missed. */
  ghost?: number[];
  /** A tag pinned to one key. */
  callout?: { day: number; text: string };
  gap: string;
  delay?: number;
  /** No animation, for share images and thumbnails. */
  still?: boolean;
  /** Small flat squares, for the card. */
  mini?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const active = new Set(activeDays);
  const count = daysInWindow(activeDays).length;
  const animated = !still && !reduce;
  // Rank the network's days from quietest to busiest, so the violet spreads from faint to
  // bright evenly instead of one record day washing every other day out.
  const ghostRank = new Map<number, number>();
  if (ghost) {
    const order = ghost
      .slice(0, 100)
      .map((n, d) => [d, n] as const)
      .filter(([, n]) => n > 0)
      .sort((a, b) => a[1] - b[1]);
    order.forEach(([d], i) => ghostRank.set(d, order.length > 1 ? i / (order.length - 1) : 1));
  }

  const pin = (day: number): ReactNode => {
    if (!callout || callout.day !== day || mini) return null;
    const row = Math.floor(day / 10);
    const col = day % 10;
    const side = row === 0 ? "below" : "above";
    const align = col <= 2 ? "start" : col >= 7 ? "end" : "center";
    const enter = animated ? { animation: `tag-in 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.2) ${delay + 1.25}s both` } : undefined;
    return (
      <>
        <span aria-hidden className="grid-pin" data-side={side} style={enter} />
        <span className="grid-tag" data-side={side} data-align={align} style={enter}>
          {callout.text}
        </span>
      </>
    );
  };

  return (
    <div
      role="img"
      aria-label={label ?? `Active on ${count} of gno.land's first 100 days`}
      className={`grid grid-cols-10 ${className}`}
      style={{ gap }}
    >
      {Array.from({ length: 100 }, (_, day) => {
        const on = active.has(day);
        const future = !on && day > today;
        const busy = !on && !future ? (ghostRank.get(day) ?? -1) + 1 : 0;
        const isToday = (day === today || day === mark) && !mini;
        const k = on ? (intensity?.get(day) ?? 0.6) : 0;
        const g = busy > 0 ? busy - 1 : 0;
        const style = { "--k": k.toFixed(3), "--g": g.toFixed(3) } as CSSProperties;
        const cls = mini
          ? `aspect-square rounded-[22%] ${on ? "mini-on" : "bg-white/8"}`
          : `relative aspect-square rounded-[22%] ${on ? "key-on" : future ? "key-future" : busy > 0 ? "key-ghost" : "key-off"} ${isToday ? "key-today" : ""}`;
        if (!animated)
          return (
            <span key={day} className={cls} style={style}>
              {pin(day)}
            </span>
          );
        // Plain CSS keyframes on transform and opacity: the compositor plays all hundred
        // without the main thread, where a hundred JS springs would stutter on slow laptops.
        const wait = on ? delay + (day % 10) * 0.035 + Math.floor(day / 10) * 0.05 : delay * 0.5 + day * 0.002;
        const enter = on ? `cell-pop 0.55s cubic-bezier(0.2, 0.9, 0.3, 1.25) ${wait}s both` : `cell-fade 0.5s ease-out ${wait}s both`;
        return (
          <span
            key={day}
            // Active days flash white as they pop in (key-flash), then settle to their colour.
            className={on && !mini ? `${cls} key-flash` : cls}
            style={
              {
                ...style,
                "--wait": `${wait}s`,
                animation: isToday && !on ? `${enter}, pulse-cell 1.6s ease-in-out ${wait + 0.5}s infinite` : enter,
              } as CSSProperties
            }
          >
            {pin(day)}
          </span>
        );
      })}
    </div>
  );
}
