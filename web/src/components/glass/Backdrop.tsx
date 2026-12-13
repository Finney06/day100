"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * The living background behind every slide: three soft light pools and two glass orbs.
 * Each slide picks a mood; on a slide change the lights recolour and the orbs glide to
 * their new places, so the story feels like one continuous space.
 */

interface Glow {
  /** Centre, in % of the frame. */
  x: number;
  y: number;
  /** Size, in % of the frame width. */
  w: number;
  h: number;
  color: string;
  opacity: number;
}

interface Orb {
  x: number;
  y: number;
  /** Diameter in u (1% of the frame width). */
  size: number;
}

export interface Mood {
  glows: [Glow, Glow, Glow];
  mint: Orb;
  violet: Orb;
}

const MINT = "rgb(30 222 168)";
const VIOLET = "rgb(122 94 255)";
const PEACH = "rgb(255 166 136)";
const SKY = "rgb(90 170 255)";

export const MOODS = {
  intro: {
    glows: [
      { x: 6, y: 88, w: 120, h: 70, color: MINT, opacity: 0.5 },
      { x: 98, y: 8, w: 110, h: 64, color: VIOLET, opacity: 0.55 },
      { x: 84, y: 62, w: 76, h: 44, color: PEACH, opacity: 0.12 },
    ],
    mint: { x: -4, y: 104, size: 30 },
    violet: { x: 108, y: 70, size: 26 },
  },
  first: {
    glows: [
      { x: 94, y: 30, w: 130, h: 80, color: VIOLET, opacity: 0.6 },
      { x: 4, y: 78, w: 110, h: 64, color: MINT, opacity: 0.38 },
      { x: 50, y: 104, w: 90, h: 40, color: SKY, opacity: 0.16 },
    ],
    mint: { x: 10, y: 90, size: 22 },
    violet: { x: 96, y: 27, size: 28 },
  },
  txs: {
    glows: [
      { x: 6, y: 88, w: 120, h: 70, color: MINT, opacity: 0.5 },
      { x: 98, y: 8, w: 110, h: 64, color: VIOLET, opacity: 0.55 },
      { x: 84, y: 62, w: 76, h: 44, color: PEACH, opacity: 0.12 },
    ],
    mint: { x: 105, y: 50, size: 30 },
    violet: { x: -6, y: 94, size: 38 },
  },
  shipped: {
    glows: [
      { x: 88, y: 18, w: 120, h: 70, color: MINT, opacity: 0.48 },
      { x: 0, y: 66, w: 110, h: 64, color: VIOLET, opacity: 0.45 },
      { x: 62, y: 96, w: 90, h: 46, color: PEACH, opacity: 0.16 },
    ],
    mint: { x: 96, y: 30, size: 26 },
    violet: { x: -2, y: 58, size: 30 },
  },
  lines: {
    glows: [
      { x: 8, y: 14, w: 120, h: 70, color: VIOLET, opacity: 0.55 },
      { x: 96, y: 78, w: 120, h: 70, color: MINT, opacity: 0.42 },
      { x: 50, y: 50, w: 90, h: 50, color: SKY, opacity: 0.1 },
    ],
    mint: { x: 102, y: 101, size: 28 },
    violet: { x: 107, y: 40, size: 26 },
  },
  apps: {
    glows: [
      { x: 50, y: -4, w: 140, h: 70, color: MINT, opacity: 0.5 },
      { x: 100, y: 92, w: 110, h: 64, color: VIOLET, opacity: 0.5 },
      { x: 0, y: 60, w: 80, h: 44, color: PEACH, opacity: 0.12 },
    ],
    mint: { x: 104, y: 27, size: 20 },
    violet: { x: 98, y: 99, size: 34 },
  },
  hour: {
    glows: [
      { x: 50, y: 52, w: 120, h: 70, color: VIOLET, opacity: 0.45 },
      { x: 0, y: 6, w: 110, h: 64, color: MINT, opacity: 0.4 },
      { x: 100, y: 96, w: 90, h: 50, color: SKY, opacity: 0.18 },
    ],
    mint: { x: 97, y: 31, size: 22 },
    violet: { x: 98, y: 86, size: 28 },
  },
  persona: {
    glows: [
      { x: 50, y: 40, w: 130, h: 80, color: MINT, opacity: 0.42 },
      { x: 100, y: 0, w: 100, h: 60, color: VIOLET, opacity: 0.5 },
      { x: 0, y: 100, w: 100, h: 60, color: VIOLET, opacity: 0.32 },
    ],
    mint: { x: 92, y: 62, size: 24 },
    violet: { x: 4, y: 50, size: 24 },
  },
  summary: {
    glows: [
      { x: 100, y: 30, w: 110, h: 64, color: MINT, opacity: 0.42 },
      { x: 0, y: 78, w: 120, h: 70, color: VIOLET, opacity: 0.5 },
      { x: 50, y: 100, w: 90, h: 40, color: PEACH, opacity: 0.1 },
    ],
    mint: { x: -7, y: 74, size: 34 },
    violet: { x: 107, y: 50, size: 26 },
  },
  quiet: {
    glows: [
      { x: 50, y: 30, w: 120, h: 70, color: MINT, opacity: 0.3 },
      { x: 100, y: 90, w: 110, h: 64, color: VIOLET, opacity: 0.4 },
      { x: 0, y: 90, w: 80, h: 44, color: SKY, opacity: 0.12 },
    ],
    mint: { x: 12, y: 84, size: 24 },
    violet: { x: 105, y: 30, size: 22 },
  },
  alert: {
    glows: [
      { x: 50, y: 20, w: 120, h: 70, color: PEACH, opacity: 0.32 },
      { x: 100, y: 90, w: 110, h: 64, color: VIOLET, opacity: 0.4 },
      { x: 0, y: 90, w: 80, h: 44, color: MINT, opacity: 0.2 },
    ],
    mint: { x: 10, y: 88, size: 22 },
    violet: { x: 92, y: 10, size: 24 },
  },
} satisfies Record<string, Mood>;

export type MoodId = keyof typeof MOODS;

const GLIDE = { duration: 1.4, ease: [0.22, 1, 0.36, 1] } as const;

/** The largest orb size any mood uses. */
const ORB_MAX = 38;

export function Backdrop({ mood, tint }: { mood: MoodId; tint?: string }) {
  const reduce = useReducedMotion();
  const m = MOODS[mood] as Mood;
  const t = reduce ? { duration: 0 } : GLIDE;

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 80% at 50% 45%, #041310 0%, #02070a 72%)" }} />
      {/* Lights and orbs move and resize with transforms, never left/top/width/height:
          a mood change then slides layers that are already drawn, instead of laying out
          and repainting them on every frame. */}
      {m.glows.map((g, i) => (
        <motion.div
          key={i}
          className="absolute inset-0"
          initial={false}
          animate={{ x: `${g.x - 50}%`, y: `${g.y - 50}%` }}
          transition={t}
        >
          <motion.div
            className="absolute inset-0"
            style={{ background: "radial-gradient(closest-side, currentColor, transparent)" }}
            initial={false}
            animate={{
              scaleX: g.w / 100,
              scaleY: g.h / 100,
              color: i === 0 && tint ? tint : g.color,
              opacity: g.opacity,
            }}
            transition={t}
          />
        </motion.div>
      ))}
      <OrbAt orb={m.mint} kind="mint" transition={t} delay={0} />
      <OrbAt orb={m.violet} kind="violet" transition={t} delay={1.7} />
      <div className="absolute inset-0 grain" />
    </div>
  );
}

function OrbAt({
  orb,
  kind,
  transition,
  delay,
}: {
  orb: Orb;
  kind: "mint" | "violet";
  transition: object;
  delay: number;
}) {
  return (
    <motion.div className="absolute inset-0" initial={false} animate={{ x: `${orb.x}%`, y: `${orb.y}%` }} transition={transition}>
      {/* Drawn at the largest orb size and scaled down, which stays crisp. */}
      <motion.div
        className="absolute top-0 left-0"
        style={{ translate: "-50% -50%", fontSize: `calc(var(--u, 3.9px) * ${ORB_MAX / 10})` }}
        initial={false}
        animate={{ scale: orb.size / ORB_MAX }}
        transition={transition}
      >
        <div
          className={`orb orb-${kind} float-orb size-[10em]`}
          style={{ animationDuration: `${kind === "mint" ? 7 : 9}s`, animationDelay: `${delay}s` }}
        />
      </motion.div>
    </motion.div>
  );
}
