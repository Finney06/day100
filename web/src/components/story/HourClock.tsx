"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { hourLabel } from "@/lib/story";

const C = 100; // centre of the face
const RIM_IN = 82; // the rim's inner edge, where it holds the glass
const RIM_OUT = 91; // the rim's outer edge
const RIM_MID = (RIM_IN + RIM_OUT) / 2; // the crest of the rim
const FACE = RIM_IN; // the clear glass face sits inside the rim
const SIDE = 5; // how much of the rim's side wall shows below it
const HAND = 62; // length of the hand
const TAIL = 13; // the short counterweight behind the hub
const TRAIL = 70; // radius of the light trail, just past the hand's tip

/** The point `deg` degrees clockwise from 12 o'clock, `r` from a centre at (C, cy). */
function pt(deg: number, r: number, cy = C) {
  const a = (deg * Math.PI) / 180;
  return { x: C + Math.sin(a) * r, y: cy - Math.cos(a) * r };
}

/** A clockwise arc from `a0` to `a1` degrees at radius `r`; draws nothing when it has no length. */
function arc(a0: number, a1: number, r: number, cy = C) {
  if (a1 - a0 < 0.5) return "M0 0";
  const p0 = pt(a0, r, cy);
  const p1 = pt(a1, r, cy);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${p0.x.toFixed(2)} ${p0.y.toFixed(2)}A${r} ${r} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
}

/** A full circle as a path, for combining shapes. */
const ring = (cy: number, r: number) => `M${C - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/** The rim's side wall: the same circle a few units lower, minus the rim itself, so only the
 *  band below the rim shows (the sliver left at the top sits under the rim). */
const WALL = ring(C + SIDE, RIM_OUT) + ring(C, RIM_OUT);

/**
 * The busiest hour on a simple glass watch face. One hand sweeps from 12 to the hour and
 * leaves a soft trail of light behind it. The face is clear glass held by a rounded rim lit
 * from the upper left, so the rim reads as a solid ring with depth. The big words above the
 * clock already say AM or PM, so the face stays clean: hour marks, one hand, nothing else.
 */
export function HourClock({ peak, className = "" }: { peak: number | null; className?: string }) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const target = peak === null ? 0 : (peak % 12) * 30;
  const start = reduce ? target : 0;

  const hand = useRef<SVGLineElement>(null);
  const handShadow = useRef<SVGLineElement>(null);
  const tail = useRef<SVGLineElement>(null);
  const base = useRef<SVGPathElement>(null);
  const body = useRef<SVGPathElement>(null);
  const head = useRef<SVGPathElement>(null);
  const light = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const set = (a: number) => {
      const tip = pt(a, HAND);
      const back = pt(a + 180, TAIL);
      const glow = pt(a, HAND * 0.7);
      hand.current?.setAttribute("x2", tip.x.toFixed(2));
      hand.current?.setAttribute("y2", tip.y.toFixed(2));
      handShadow.current?.setAttribute("x2", (tip.x + 2).toFixed(2));
      handShadow.current?.setAttribute("y2", (tip.y + 4).toFixed(2));
      tail.current?.setAttribute("x2", back.x.toFixed(2));
      tail.current?.setAttribute("y2", back.y.toFixed(2));
      base.current?.setAttribute("d", arc(0, a, TRAIL));
      body.current?.setAttribute("d", arc(Math.max(0, a - 75), a, TRAIL));
      head.current?.setAttribute("d", arc(Math.max(0, a - 22), a, TRAIL));
      light.current?.setAttribute("cx", glow.x.toFixed(2));
      light.current?.setAttribute("cy", glow.y.toFixed(2));
    };
    if (reduce || target === 0) {
      set(target);
      return;
    }
    set(0);
    const controls = animate(0, target, { delay: 0.55, duration: 1.5, ease: [0.16, 1, 0.3, 1], onUpdate: set });
    return () => controls.stop();
  }, [target, reduce]);

  const tip0 = pt(start, HAND);
  const back0 = pt(start + 180, TAIL);
  const glow0 = pt(start, HAND * 0.7);

  return (
    <svg
      viewBox="-6 -6 212 226"
      className={className}
      role="img"
      aria-label={peak === null ? "No activity by hour" : `A clock with its hand on ${hourLabel(peak)}, your busiest hour.`}
    >
      <defs>
        <radialGradient id={`halo-${id}`} r="50%">
          <stop offset="86%" stopColor="#6cf6ce" stopOpacity="0" />
          <stop offset="91%" stopColor="#6cf6ce" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#6cf6ce" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`face-${id}`} cx="32%" cy="22%" r="90%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
        </radialGradient>
        <radialGradient id={`light-${id}`}>
          <stop offset="0%" stopColor="#6cf6ce" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#6cf6ce" stopOpacity="0" />
        </radialGradient>
        {/* The rim is a rounded ring lit from the upper left. Its outer slope faces the light
            on the upper left and turns away on the lower right; its inner slope does the
            opposite. Two bands with opposite shading make the ring look round. */}
        <linearGradient id={`rimOut-${id}`} x1="0.15" y1="0.05" x2="0.85" y2="0.95">
          <stop offset="0%" stopColor="#f6fffc" />
          <stop offset="30%" stopColor="#d3e2de" />
          <stop offset="62%" stopColor="#748a85" />
          <stop offset="100%" stopColor="#1a2321" />
        </linearGradient>
        <linearGradient id={`rimIn-${id}`} x1="0.15" y1="0.05" x2="0.85" y2="0.95">
          <stop offset="0%" stopColor="#182120" />
          <stop offset="38%" stopColor="#556965" />
          <stop offset="72%" stopColor="#bfd2cd" />
          <stop offset="100%" stopColor="#f2fdf9" />
        </linearGradient>
        <linearGradient id={`wall-${id}`} gradientUnits="userSpaceOnUse" x1="0" y1={C + 40} x2="0" y2={C + SIDE + RIM_OUT}>
          <stop offset="0%" stopColor="#4b5c58" />
          <stop offset="100%" stopColor="#101817" />
        </linearGradient>
        <radialGradient id={`well-${id}`} cx="50%" cy="42%" r="60%">
          <stop offset="70%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#0a2a24" stopOpacity="0.3" />
        </radialGradient>
        <radialGradient id={`dome-${id}`} cx="38%" cy="18%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.3" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`shadow-${id}`}>
          <stop offset="0%" stopColor="#000000" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <filter id={`soft-${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <filter id={`glow-${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.8" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* The watch's shadow on the slide, and a faint mint halo */}
      <ellipse cx={C} cy={C + 18} rx={94} ry={84} fill={`url(#shadow-${id})`} />
      <circle cx={C} cy={C} r={100} fill={`url(#halo-${id})`} />

      {/* The clear glass face */}
      <circle cx={C} cy={C} r={FACE} fill="#ffffff" fillOpacity={0.035} />
      <circle cx={C} cy={C} r={FACE} fill={`url(#face-${id})`} />
      <circle cx={C} cy={C} r={FACE} fill={`url(#well-${id})`} />

      {/* The rim's shadow on the glass: light comes from the upper left, so it falls just
          inside the rim on that side and hides under the rim on the other. */}
      <circle cx={C + 1.2} cy={C + 2.4} r={RIM_IN} fill="none" stroke="#000000" strokeOpacity={0.45} strokeWidth={3} filter={`url(#soft-${id})`} />

      {/* The rim: its side wall underneath, then its two rounded slopes, a glossy highlight
          along the crest and a soft reflection on the inner slope. */}
      <path d={WALL} fill={`url(#wall-${id})`} fillRule="evenodd" />
      <path d={arc(105, 255, RIM_OUT - 0.4, C + SIDE)} fill="none" stroke="#ffffff" strokeOpacity={0.16} strokeWidth={0.8} />
      <circle cx={C} cy={C} r={(RIM_MID + RIM_OUT) / 2} fill="none" stroke={`url(#rimOut-${id})`} strokeWidth={RIM_OUT - RIM_MID} />
      <circle cx={C} cy={C} r={(RIM_IN + RIM_MID) / 2} fill="none" stroke={`url(#rimIn-${id})`} strokeWidth={RIM_MID - RIM_IN} />
      <circle cx={C} cy={C} r={RIM_OUT - 0.4} fill="none" stroke="#ffffff" strokeOpacity={0.14} strokeWidth={0.8} />
      <path d={arc(-62, -16, RIM_MID + 1.6)} fill="none" stroke="#ffffff" strokeOpacity={0.95} strokeWidth={1.4} strokeLinecap="round" />
      <path d={arc(112, 158, RIM_IN + 2)} fill="none" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={1.1} strokeLinecap="round" />

      {/* A glow on the glass that follows the hand */}
      <circle ref={light} cx={glow0.x} cy={glow0.y} r={46} fill={`url(#light-${id})`} />

      {/* Hour marks: 12, 3, 6 and 9 longer, 12 the brightest */}
      {Array.from({ length: 12 }, (_, n) => {
        const major = n % 3 === 0;
        const a = pt(n * 30, major ? 72 : 75.5);
        const b = pt(n * 30, 79);
        return (
          <line
            key={n}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke="#ffffff"
            strokeOpacity={n === 0 ? 0.85 : major ? 0.5 : 0.26}
            strokeWidth={major ? 1.8 : 1.2}
            strokeLinecap="round"
          />
        );
      })}

      {/* The trail of light from 12 to the hour: violet, then mint, then a bright head */}
      <path ref={base} d={arc(0, start, TRAIL)} fill="none" stroke="#b3a6ff" strokeOpacity={0.3} strokeWidth={3.5} />
      <path ref={body} d={arc(Math.max(0, start - 75), start, TRAIL)} fill="none" stroke="#6cf6ce" strokeOpacity={0.55} strokeWidth={3.5} />
      <path
        ref={head}
        d={arc(Math.max(0, start - 22), start, TRAIL)}
        fill="none"
        stroke="#dcfff4"
        strokeOpacity={0.95}
        strokeWidth={3.5}
        strokeLinecap="round"
        filter={`url(#glow-${id})`}
      />

      {/* The hand's shadow on the face, so it floats above it */}
      <line ref={handShadow} x1={C + 2} y1={C + 4} x2={tip0.x + 2} y2={tip0.y + 4} stroke="#000000" strokeOpacity={0.55} strokeWidth={4} strokeLinecap="round" filter={`url(#soft-${id})`} />

      {/* The hand, its counterweight and the hub */}
      <line ref={tail} x1={C} y1={C} x2={back0.x} y2={back0.y} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={3.4} strokeLinecap="round" />
      <line
        ref={hand}
        x1={C}
        y1={C}
        x2={tip0.x}
        y2={tip0.y}
        stroke="#ffffff"
        strokeWidth={3.4}
        strokeLinecap="round"
        filter={`url(#glow-${id})`}
      />
      <circle cx={C + 1} cy={C + 2.5} r={6.5} fill="#000000" fillOpacity={0.45} filter={`url(#soft-${id})`} />
      <circle cx={C} cy={C} r={6.5} fill="#0b1f1a" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={1} />
      <circle cx={C} cy={C} r={2.8} fill="#ffffff" />
      <circle cx={C - 1.6} cy={C - 2} r={1.4} fill="#ffffff" fillOpacity={0.7} />

      {/* The glass dome over the face: a soft sheen from the upper left */}
      <circle cx={C} cy={C} r={FACE} fill={`url(#dome-${id})`} pointerEvents="none" />
    </svg>
  );
}
