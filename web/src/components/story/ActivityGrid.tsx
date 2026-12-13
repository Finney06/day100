"use client";

import { useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";
import { daysInWindow } from "@/lib/story";

/**
 * gno.land's first 100 days as a 10x10 grid of glass keys, Sep 12 (Day 0) to Dec 20
 * (Day 99). Days this address was active light up mint, brighter on busier days; days
 * still to come are outlined; today wears a white ring.
 */
export function ActivityGrid({
  activeDays,
  intensity,
  today,
  mark,
  label,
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
        const isToday = (day === today || day === mark) && !mini;
        const k = on ? (intensity?.get(day) ?? 0.6) : 0;
        const style = { "--k": k.toFixed(3) } as CSSProperties;
        const cls = mini
          ? `aspect-square rounded-[22%] ${on ? "mini-on" : "bg-white/8"}`
          : `relative aspect-square rounded-[22%] ${on ? "key-on" : future ? "key-future" : "key-off"} ${isToday ? "key-today" : ""}`;
        if (!animated) return <span key={day} className={cls} style={style} />;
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
          />
        );
      })}
    </div>
  );
}
