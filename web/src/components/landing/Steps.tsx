"use client";

import { motion, useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";
import { PixelSvg } from "@/components/PixelSvg";
import { GLYPHS } from "@/lib/pixels";
import { Tilt } from "./Tilt";

const STEPS = [
  {
    title: "Reads the chain",
    body: "Every transaction your address signed on gno.land mainnet and the Onyx testnet, read from gno.land's public indexer. You don't sign anything just to look.",
    art: <ChainArt />,
  },
  {
    title: "Tells your story",
    body: "Full-screen slides: your first move, what you did and shipped, your lines of Gno, where you rank among everyone on mainnet, and your persona.",
    art: <StoryArt />,
  },
  {
    title: "Gives you a badge",
    body: "Claim your numbered Day 100 badge. It's saved on gno.land, it adds your name to a public wall, and other apps can check it. For a newcomer, it's a perfect first transaction.",
    art: <BadgeArt />,
  },
];

/** The three steps, each with a small 3D scene: the chain being read, a story, a badge. */
export function Steps() {
  return (
    <ol className="mt-12 grid gap-5 md:grid-cols-3">
      {STEPS.map((step, i) => (
        <motion.li
          key={step.title}
          initial={{ opacity: 0, y: 44 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ delay: i * 0.12, type: "spring", stiffness: 120, damping: 19 }}
        >
          <Tilt className="h-full" rounded="rounded-[30px]" max={7}>
            <div className="glass flex h-full flex-col rounded-[30px] p-7 sm:p-8">
              <div className="relative h-[170px] overflow-hidden rounded-[22px] border border-white/8 bg-[radial-gradient(90%_90%_at_50%_100%,rgb(30_222_168/0.13),transparent_70%)]">
                {step.art}
              </div>
              <span
                className="mt-7 grid size-11 place-items-center rounded-2xl font-mono text-sm font-semibold text-[#03261c]"
                style={{
                  background: "radial-gradient(120% 120% at 30% 18%, #e6fff7 0%, #6cf0c8 45%, #0f9a74 100%)",
                  boxShadow: "inset 0 1px 1px rgb(255 255 255 / 0.9), 0 10px 24px -10px rgb(40 220 170 / 0.7)",
                }}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-5 font-display text-3xl font-normal tracking-[-0.03em]">{step.title}</h3>
              <p className="mt-3 leading-relaxed text-mist/65">{step.body}</p>
            </div>
          </Tilt>
        </motion.li>
      ))}
    </ol>
  );
}

/** A glass cube, `size` px, turning slowly. */
function Cube({ size, spin, delay = 0, lit = false }: { size: number; spin: number; delay?: number; lit?: boolean }) {
  const reduce = useReducedMotion();
  const half = size / 2;
  const face = (transform: string, shade: number): CSSProperties => ({
    position: "absolute",
    inset: 0,
    transform: `${transform} translateZ(${half}px)`,
    borderRadius: size * 0.16,
    border: "1px solid rgb(255 255 255 / 0.35)",
    background: lit
      ? `linear-gradient(135deg, rgb(236 255 249 / ${0.85 - shade}), rgb(94 242 194 / ${0.75 - shade}))`
      : `linear-gradient(135deg, rgb(160 250 220 / ${0.42 - shade}), rgb(18 173 133 / ${0.5 - shade}))`,
    boxShadow: lit ? "0 0 24px rgb(94 242 194 / 0.55)" : "none",
  });
  return (
    <div style={{ width: size, height: size, perspective: 600 }}>
      <motion.div
        className="relative size-full"
        style={{ transformStyle: "preserve-3d", rotateX: -24 }}
        initial={{ rotateY: 35 }}
        animate={reduce ? undefined : { rotateY: [35, 395] }}
        transition={{ duration: spin, repeat: Infinity, ease: "linear", delay }}
      >
        <div style={face("rotateY(0deg)", 0)} />
        <div style={face("rotateY(180deg)", 0.15)} />
        <div style={face("rotateY(90deg)", 0.08)} />
        <div style={face("rotateY(-90deg)", 0.08)} />
        <div style={face("rotateX(90deg)", 0)} />
        <div style={face("rotateX(-90deg)", 0.2)} />
      </motion.div>
    </div>
  );
}

function ChainArt() {
  const reduce = useReducedMotion();
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-5">
      <div aria-hidden className="absolute top-1/2 right-[18%] left-[18%] h-px bg-gradient-to-r from-transparent via-mint/60 to-transparent" />
      <Cube size={46} spin={14} />
      <Cube size={58} spin={14} delay={-4} lit />
      <Cube size={46} spin={14} delay={-8} />
      {!reduce && (
        <motion.div
          aria-hidden
          className="absolute inset-y-4 w-10 rounded-full"
          style={{ background: "linear-gradient(90deg, transparent, rgb(194 251 231 / 0.35), transparent)", filter: "blur(2px)" }}
          animate={{ left: ["-12%", "100%"] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut", repeatDelay: 0.6 }}
        />
      )}
    </div>
  );
}

function StoryArt() {
  const reduce = useReducedMotion();
  return (
    <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: 700 }}>
      <motion.div
        className="relative h-[142px] w-[88px] rounded-[18px] border border-white/25 p-2.5"
        style={{
          background: "linear-gradient(160deg, rgb(40 70 62 / 0.85), rgb(10 22 24 / 0.9))",
          boxShadow: "0 24px 40px -18px rgb(0 0 0 / 0.8), inset 0 1px 0 rgb(255 255 255 / 0.4)",
          rotateY: -16,
          rotateX: 8,
        }}
        animate={reduce ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      >
        <div className="flex gap-1">
          {[0, 1, 2, 3, 4].map((n) => (
            <span key={n} className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/20">
              {n < 2 && <span className="absolute inset-0 bg-white/90" />}
              {n === 2 && !reduce && (
                <motion.span
                  className="absolute inset-0 origin-left bg-white/90"
                  animate={{ scaleX: [0, 1] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: "linear" }}
                />
              )}
            </span>
          ))}
        </div>
        <p className="mt-6 font-mono text-[7px] tracking-[0.14em] text-mint-pale/80 uppercase">Transactions</p>
        <p className="mt-0.5 font-display text-[30px] leading-none font-semibold tracking-[-0.04em]">286</p>
        <div className="mt-3 flex h-[34px] items-end gap-[3px]">
          {[30, 55, 40, 80, 62, 100, 74].map((h, n) => (
            <span key={n} className="flex-1 rounded-[2px] bg-gradient-to-t from-mint-deep to-mint-soft" style={{ height: `${h}%` }} />
          ))}
        </div>
      </motion.div>
      <div aria-hidden className="orb orb-violet absolute top-[18%] right-[22%] size-[26px] text-[2.6px]" />
    </div>
  );
}

function BadgeArt() {
  const reduce = useReducedMotion();
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ perspective: 600 }}>
      <motion.div
        className="relative grid size-[86px] place-items-center rounded-[26px] text-white"
        style={{
          background: "radial-gradient(120% 120% at 30% 18%, #d6fff3 0%, #45e4b5 42%, #0b8a67 100%)",
          boxShadow: "inset 0 1px 1px rgb(255 255 255 / 0.95), inset 0 -4px 10px rgb(0 60 45 / 0.5), 0 18px 34px -12px rgb(40 220 170 / 0.75)",
          transformStyle: "preserve-3d",
        }}
        animate={reduce ? undefined : { rotateY: [0, 360] }}
        transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
      >
        <PixelSvg rows={GLYPHS.architect} gap={0.14} className="size-[52px] drop-shadow-[0_1px_2px_rgb(0_60_45/0.5)]" />
        <span aria-hidden className="absolute inset-0 overflow-hidden rounded-[inherit]">
          <span className="sheen-sweep absolute inset-y-0 left-0 w-1/2" />
        </span>
      </motion.div>
      <span aria-hidden className="mt-4 h-2.5 w-20 rounded-[50%] bg-mint/25 blur-md" />
      <span className="absolute right-5 bottom-4 font-mono text-[10px] tracking-[0.14em] text-mist/50">#0001</span>
    </div>
  );
}
