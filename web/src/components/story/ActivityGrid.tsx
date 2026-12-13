"use client";

import { motion, useReducedMotion } from "motion/react";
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
        return (
          <motion.span
            key={day}
            className={cls}
            style={isToday && !on ? { ...style, animation: "pulse-cell 1.6s ease-in-out infinite" } : style}
            initial={on ? { scale: 0.2, opacity: 0, filter: "brightness(3)" } : { opacity: 0 }}
            animate={{ scale: 1, opacity: 1, filter: "brightness(1)" }}
            transition={
              on
                ? { delay: delay + (day % 10) * 0.035 + Math.floor(day / 10) * 0.05, type: "spring", stiffness: 420, damping: 20 }
                : { delay: delay * 0.5 + day * 0.002, duration: 0.5 }
            }
          />
        );
      })}
    </div>
  );
}
