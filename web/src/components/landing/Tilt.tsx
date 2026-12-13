"use client";

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import type { PointerEvent, ReactNode } from "react";

/**
 * A surface that leans toward the mouse in 3D, with a soft light that follows it across the
 * glass. Touch screens and reduced-motion settings get a still surface.
 */
export function Tilt({
  children,
  max = 9,
  className = "",
  rounded = "rounded-[30px]",
}: {
  children: ReactNode;
  /** Largest lean, in degrees. */
  max?: number;
  className?: string;
  /** The child's corner radius, so the light stays inside it. */
  rounded?: string;
}) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 170, damping: 18, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 170, damping: 18, mass: 0.6 });
  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const rotateX = useTransform(sy, [0, 1], [max * 0.75, -max * 0.75]);
  const gx = useTransform(sx, (v) => `${(v * 100).toFixed(1)}%`);
  const gy = useTransform(sy, (v) => `${(v * 100).toFixed(1)}%`);
  const light = useMotionTemplate`radial-gradient(50% 45% at ${gx} ${gy}, rgb(255 255 255 / 0.16), transparent 72%)`;

  function move(e: PointerEvent<HTMLDivElement>) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  }

  function leave() {
    px.set(0.5);
    py.set(0.5);
  }

  return (
    <div className={`[perspective:1200px] ${className}`} onPointerMove={move} onPointerLeave={leave}>
      {/* No preserve-3d here: it would switch off the glass blur (backdrop-filter) of the children. */}
      <motion.div className={`relative h-full ${rounded}`} style={{ rotateX, rotateY }}>
        {children}
        <motion.div aria-hidden className={`pointer-events-none absolute inset-0 ${rounded}`} style={{ background: light }} />
      </motion.div>
    </div>
  );
}
