"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { hourLabel } from "@/lib/story";

const C = 100; // centre of the face
const FACE = 88; // radius of the glass face
const HAND = 62; // length of the hand
const TAIL = 13; // the short counterweight behind the hub
const TRAIL = 70; // radius of the light trail, just past the hand's tip

/** The outline of the face (centred at C) joined with the case side (6 lower), drawn as one
 *  shape just outside the white rim. */
const EDGE = FACE + 3.6;
const EX = Math.sqrt(EDGE * EDGE - 9);
const OUTLINE = `M${(C - EX).toFixed(2)} ${C + 3}A${EDGE} ${EDGE} 0 1 1 ${(C + EX).toFixed(2)} ${C + 3}A${EDGE} ${EDGE} 0 1 1 ${(C - EX).toFixed(2)} ${C + 3}Z`;

/** The point `deg` degrees clockwise from 12 o'clock, `r` from the centre. */
function pt(deg: number, r: number) {
  const a = (deg * Math.PI) / 180;
  return { x: C + Math.sin(a) * r, y: C - Math.cos(a) * r };
}

/** A clockwise arc from `a0` to `a1` degrees at radius `r`; draws nothing when it has no length. */
function arc(a0: number, a1: number, r: number) {
  if (a1 - a0 < 0.5) return "M0 0";
  const p0 = pt(a0, r);
  const p1 = pt(a1, r);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${p0.x.toFixed(2)} ${p0.y.toFixed(2)}A${r} ${r} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
}

/**
 * The busiest hour on a simple glass watch face. One hand sweeps from 12 to the hour and
 * leaves a soft trail of light behind it. The big words above the clock already say AM or
 * PM, so the face stays clean: hour marks, one hand, nothing else.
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
        <linearGradient id={`rim-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#aaffe4" stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id={`light-${id}`}>
          <stop offset="0%" stopColor="#6cf6ce" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#6cf6ce" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`side-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.14" />
        </linearGradient>
        <linearGradient id={`bezel-${id}`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="40%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.45" />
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

      {/* A 3D glass watch: its shadow, the thick side of its case, a lit bezel, and the face
          set into it, darker at the edges like a shallow well. */}
      <ellipse cx={C} cy={C + 16} rx={92} ry={84} fill={`url(#shadow-${id})`} />
      <circle cx={C} cy={C} r={100} fill={`url(#halo-${id})`} />
      <circle cx={C} cy={C + 6} r={FACE + 2} fill={`url(#side-${id})`} />
      {/* A dark 2px contour around the whole watch, face and case side together, so the
          glass reads as a solid object with a real edge, like a lens outlined by refraction. */}
      <path d={OUTLINE} fill="none" stroke="#020807" strokeOpacity={0.85} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={C} cy={C} r={FACE + 2} fill="#ffffff" fillOpacity={0.04} stroke="#ffffff" strokeOpacity={0.85} strokeWidth={1.6} />
      <circle cx={C} cy={C} r={FACE - 2.5} fill="none" stroke={`url(#bezel-${id})`} strokeWidth={6} />
      <circle cx={C} cy={C} r={FACE - 6} fill="#ffffff" fillOpacity={0.035} />
      <circle cx={C} cy={C} r={FACE - 6} fill={`url(#face-${id})`} />
      <circle cx={C} cy={C} r={FACE - 6} fill={`url(#well-${id})`} stroke="#ffffff" strokeOpacity={0.12} strokeWidth={1} />
      {/* A fine dark seam where the bezel meets the face, so the bezel sits raised */}
      <circle cx={C} cy={C} r={FACE - 5.5} fill="none" stroke="#020807" strokeOpacity={0.4} strokeWidth={1} />
      <path d={arc(-64, -20, FACE - 1)} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1.4} strokeLinecap="round" />

      {/* A glow on the glass that follows the hand */}
      <circle ref={light} cx={glow0.x} cy={glow0.y} r={46} fill={`url(#light-${id})`} />

      {/* Hour marks: 12, 3, 6 and 9 longer, 12 the brightest */}
      {Array.from({ length: 12 }, (_, n) => {
        const major = n % 3 === 0;
        const a = pt(n * 30, major ? 74 : 77);
        const b = pt(n * 30, 82);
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

      {/* The glass dome over everything: a soft sheen from the upper left */}
      <circle cx={C} cy={C} r={FACE - 6} fill={`url(#dome-${id})`} pointerEvents="none" />
    </svg>
  );
}
