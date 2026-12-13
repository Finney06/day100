"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { hourLabel } from "@/lib/story";

const LABELS = [
  { h: 0, text: "12 AM" },
  { h: 6, text: "6 AM" },
  { h: 12, text: "12 PM" },
  { h: 18, text: "6 PM" },
];

/** A glowing 24-hour dial: one light bar per hour, longest where this address is busiest. */
export function HourClock({ hist, peak, className = "" }: { hist: number[]; peak: number | null; className?: string }) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const max = Math.max(1, ...hist);
  const c = 100;
  const inner = 30;
  const reach = 58;
  const angle = (h: number) => (h / 24) * Math.PI * 2 - Math.PI / 2;
  const point = (h: number, r: number) => ({ x: c + Math.cos(angle(h)) * r, y: c + Math.sin(angle(h)) * r });

  return (
    <svg
      viewBox="-16 -16 232 232"
      className={className}
      role="img"
      aria-label={peak === null ? "No activity by hour" : `Activity by hour of day, busiest at ${hourLabel(peak)}`}
    >
      <defs>
        <radialGradient id={`disc-${id}`} cx="35%" cy="25%" r="85%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
        </radialGradient>
        <linearGradient id={`rim-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="45%" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#aaffe4" stopOpacity="0.45" />
        </linearGradient>
        <filter id={`glow-${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* The glass disc */}
      <circle cx={c} cy={c} r={inner + reach + 6} fill={`url(#disc-${id})`} stroke={`url(#rim-${id})`} strokeWidth={0.9} />

      {hist.map((_, h) => {
        const a = point(h, inner);
        const b = point(h, inner + reach);
        return (
          <line key={`t${h}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#fff" strokeOpacity={0.07} strokeWidth={6.5} strokeLinecap="round" />
        );
      })}
      {hist.map((v, h) => {
        if (v === 0) return null;
        const isPeak = h === peak;
        const a = point(h, inner);
        const b = point(h, inner + 4 + (v / max) * (reach - 4));
        return (
          <motion.line
            key={h}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={isPeak ? "#ffffff" : "#6cf6ce"}
            strokeOpacity={isPeak ? 1 : 0.35 + 0.6 * (v / max)}
            strokeWidth={6.5}
            strokeLinecap="round"
            filter={`url(#glow-${id})`}
            initial={reduce ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: 0.55 + ((h + 18) % 24) * 0.03, duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          />
        );
      })}
      {LABELS.map(({ h, text }) => {
        const p = point(h, inner + reach + 15);
        return (
          <text
            key={h}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#dcfff5"
            fillOpacity={0.55}
            style={{ fontFamily: "var(--font-mono)", fontSize: 7.5, letterSpacing: "0.06em" }}
          >
            {text}
          </text>
        );
      })}
      <circle cx={c} cy={c} r={inner - 9} fill="none" stroke="#fff" strokeOpacity={0.16} strokeWidth={0.8} />
      {peak !== null ? <circle cx={c} cy={c} r={3.6} fill="#8f7bff" filter={`url(#glow-${id})`} /> : null}
    </svg>
  );
}
