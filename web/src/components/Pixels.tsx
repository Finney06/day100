"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { GLYPHS, digitRows, type GlyphId } from "@/lib/pixels";

/** Small seeded random generator, so blocks land in the same order on every render. */
function seeded(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface GridProps {
  rows: readonly string[];
  /** Size of one block, any CSS length. */
  cell: string;
  gap: string;
  /** Seconds before the first block lands. */
  delay?: number;
  /** Seconds over which all blocks land. */
  spread?: number;
  seed?: number;
  className?: string;
}

/** Pixel art made of separate blocks that drop into place. For large, animated pieces. */
function BlockGrid({ rows, cell, gap, delay = 0, spread = 0.8, seed = 7, className }: GridProps) {
  const reduce = useReducedMotion();

  const blocks = useMemo(() => {
    const rand = seeded(seed);
    const out: { r: number; c: number; t: number }[] = [];
    rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) if (row[c] === "#") out.push({ r, c, t: rand() });
    });
    return out;
  }, [rows, seed]);

  return (
    <div
      aria-hidden
      className={className}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${rows[0]?.length ?? 0}, ${cell})`,
        gridTemplateRows: `repeat(${rows.length}, ${cell})`,
        gap,
      }}
    >
      {blocks.map(({ r, c, t }) => (
        <motion.span
          key={`${r}-${c}`}
          className="block rounded-[14%] bg-current"
          style={{ gridRow: r + 1, gridColumn: c + 1 }}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: "-240%", scale: 0.35 }}
          animate={{ opacity: 1, y: "0%", scale: 1 }}
          transition={
            reduce
              ? { delay: delay + t * 0.3, duration: 0.3 }
              : { delay: delay + t * spread, type: "spring", stiffness: 520, damping: 26, mass: 0.75 }
          }
        />
      ))}
    </div>
  );
}

/** Digits drawn as pixel blocks that drop into place. */
export function PixelNumber({ value, label, ...grid }: { value: string; label?: string } & Omit<GridProps, "rows">) {
  const rows = useMemo(() => digitRows(value), [value]);
  return (
    <div role="img" aria-label={label ?? value}>
      <BlockGrid rows={rows} {...grid} />
    </div>
  );
}

/** A persona's 7x7 emblem, animated. */
export function Glyph({ id, label, ...grid }: { id: GlyphId; label?: string } & Omit<GridProps, "rows">) {
  return (
    <div role="img" aria-label={label ?? id}>
      <BlockGrid rows={GLYPHS[id]} {...grid} />
    </div>
  );
}
