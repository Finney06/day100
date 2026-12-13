"use client";

import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const numbers = new Intl.NumberFormat("en-US");

/** Fades and lifts its children in. */
export function Reveal({
  children,
  delay = 0,
  y = 22,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.75, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}

/** A sentence whose words rise out of a mask one after another. */
export function Words({
  text,
  delay = 0,
  stagger = 0.055,
  className,
  style,
  as: Tag = "p",
}: {
  text: string;
  delay?: number;
  stagger?: number;
  className?: string;
  style?: CSSProperties;
  as?: "p" | "span";
}) {
  const reduce = useReducedMotion();
  const words = text.split(" ");
  return (
    <Tag className={className} style={style}>
      <span className="sr-only">{text}</span>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} aria-hidden>
          {/* The mask reaches below the line so descenders (g, p, y) aren't cut off. */}
          <span className="inline-block overflow-hidden pb-[0.26em] align-bottom -mb-[0.26em]">
            <motion.span
              className="inline-block"
              initial={reduce ? { opacity: 0 } : { y: "135%" }}
              animate={reduce ? { opacity: 1 } : { y: "0%" }}
              transition={{ delay: delay + i * stagger, duration: 0.8, ease: EASE_OUT }}
            >
              {word}
            </motion.span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}

/** A number that counts up from zero. Screen readers get the final value straight away. */
export function CountUp({
  value,
  delay = 0.3,
  duration = 1.9,
  className,
  style,
}: {
  value: number;
  delay?: number;
  duration?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const final = numbers.format(value);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reduce || value === 0) {
      node.textContent = final;
      return;
    }
    const controls = animate(0, value, {
      delay,
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        node.textContent = numbers.format(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [value, delay, duration, reduce, final]);

  return (
    <span className={className} style={style}>
      <span className="sr-only">{final}</span>
      <span ref={ref} aria-hidden className="tabular-nums">
        0
      </span>
    </span>
  );
}

export function formatNumber(n: number): string {
  return numbers.format(n);
}
