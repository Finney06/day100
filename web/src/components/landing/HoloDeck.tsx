"use client";

import {
  AnimatePresence,
  type Easing,
  type MotionValue,
  motion,
  type TargetAndTransition,
  type Transition,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { type CSSProperties, type MouseEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { PixelSvg } from "@/components/PixelSvg";
import { Wordmark } from "@/components/Wordmark";
import { gnolandDay } from "@/lib/gnoland";
import type { Persona } from "@/lib/persona";
import { GLYPHS } from "@/lib/pixels";
import { dayIntensity, type WrappedStats } from "@/lib/stats";
import { daysInWindow, fmt, hourLabel, plural, whoLabel } from "@/lib/story";

export type DeckCard = { id: string; stats: WrappedStats; peak: number | null; persona: Persona };

/** Where each place in the deck sits, front first. x and y are fractions of the card's own size. */
const PLACES = [
  { x: 0, y: 0, z: 0, rotateZ: 0, rotateY: 0, scale: 1, dim: 0 },
  { x: 0.4, y: -0.05, z: -150, rotateZ: 7, rotateY: -20, scale: 0.9, dim: 0.42 },
  { x: -0.4, y: -0.035, z: -250, rotateZ: -8, rotateY: 20, scale: 0.84, dim: 0.56 },
];
/** The point a shuffled card swings out to, off the deck's left side, before it tucks in. */
const OUT = { x: -1.18, y: -0.07, z: -30, rotateZ: -15, rotateY: 30, scale: 0.97 };
const FLIGHT_S = 1.05;
const AUTO_MS = 4600;
const SPRING = { type: "spring", stiffness: 120, damping: 19, mass: 0.9 } as const;
/** Out fast, then a long, soft settle into its new place. */
const FLIGHT_EASE: Easing[] = ["easeOut", [0.3, 0.7, 0.2, 1]];

type Flight = { id: number; dir: "next" | "prev"; n: number };

const pct = (f: number) => `${f * 100}%`;

/** The number each persona is about, so every card leads with one big figure. */
function heroFor(card: DeckCard, today: number): { value: string; label: string } {
  const { stats: s, persona, peak } = card;
  const first = s.firstMove ? gnolandDay(s.firstMove.time) : null;
  const active = daysInWindow(s.activeDays).length;
  switch (persona.id) {
    case "newcomer":
      return { value: `Day ${Math.min(Math.max(today, 0), 100)}`, label: "Chapter one starts here" };
    case "architect":
      return s.packages.length > 0
        ? { value: fmt(s.packages.length), label: `${plural(s.packages.length, "package")} shipped` }
        : { value: fmt(s.txCount), label: plural(s.txCount, "transaction") };
    case "regular":
      return { value: fmt(active), label: `${plural(active, "day")} on chain` };
    case "explorer":
      return { value: fmt(s.appsUsed), label: `${plural(s.appsUsed, "realm")} explored` };
    case "nightowl":
      return { value: peak === null ? "—" : hourLabel(peak), label: "Busiest hour" };
    case "pioneer":
      return { value: first === null ? "—" : `Day ${first}`, label: "First move" };
    default:
      return { value: fmt(s.txCount), label: plural(s.txCount, "transaction") };
  }
}

/** One quiet line of context under the big number. */
function contextFor(card: DeckCard): string {
  const s = card.stats;
  if (card.persona.id === "newcomer") {
    return s.standing ? `Address #${fmt(s.standing.rank)} on mainnet` : `${fmt(s.txCount)} ${plural(s.txCount, "transaction")} so far`;
  }
  const first = s.firstMove ? gnolandDay(s.firstMove.time) : null;
  const parts = [`${fmt(s.txCount)} ${plural(s.txCount, "transaction")}`];
  if (first !== null) parts.push(first < 0 ? "here before launch" : `first move Day ${first}`);
  return parts.join(" · ");
}

/**
 * The sample passes as a living deck of holographic cards. The front card leads with one
 * big number and leans toward the mouse; every few seconds it swings out and tucks in at
 * the back, and the light behind the deck takes the next persona's colour. Tap or swipe
 * to shuffle, tap the front card to watch that story.
 *
 * Everything that moves is a transform or an opacity, so it stays smooth on a modest
 * laptop: no blur filters, no backdrop blur.
 */
export function HoloDeck({ cards, today }: { cards: DeckCard[]; today: number }) {
  const reduce = Boolean(useReducedMotion());
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { amount: 0.35 });
  const [deck, setDeck] = useState<{ order: number[]; flight: Flight | null }>(() => ({
    // Lead with the middle card (the builder), the most to look at.
    order: cards.length === 3 ? [1, 2, 0] : cards.map((_, i) => i),
    flight: null,
  }));
  const [hovering, setHovering] = useState(false);
  const touched = useRef(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const next = useCallback(
    () =>
      setDeck(({ order, flight }) => ({
        order: [...order.slice(1), order[0]],
        flight: { id: order[0], dir: "next", n: (flight?.n ?? 0) + 1 },
      })),
    [],
  );
  const prev = useCallback(
    () =>
      setDeck(({ order, flight }) => ({
        order: [order[order.length - 1], ...order.slice(0, -1)],
        flight: { id: order[order.length - 1], dir: "prev", n: (flight?.n ?? 0) + 1 },
      })),
    [],
  );
  const by = (fn: () => void) => () => {
    touched.current = Date.now();
    fn();
  };

  // Shuffle by itself while the deck is on screen and nobody is handling it.
  useEffect(() => {
    if (reduce || !inView || hovering) return;
    const t = window.setInterval(() => {
      if (!document.hidden && Date.now() - touched.current > 7000) next();
    }, AUTO_MS);
    return () => window.clearInterval(t);
  }, [reduce, inView, hovering, next]);

  // The front card leans toward the mouse, and its glare follows.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 140, damping: 18 });
  const sy = useSpring(py, { stiffness: 140, damping: 18 });
  const tiltY = useTransform(sx, [-1, 1], [-11, 11]);
  const tiltX = useTransform(sy, [-1, 1], [9, -9]);
  const glareX = useTransform(sx, [-1, 1], ["-22%", "22%"]);
  const glareY = useTransform(sy, [-1, 1], ["-18%", "18%"]);

  function move(e: PointerEvent<HTMLDivElement>) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)));
    py.set(Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)));
  }

  const front = cards[deck.order[0]];
  const last = PLACES.length - 1;

  return (
    <div className="relative">
      {/* The light behind the deck takes the front card's colour. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[-6%] bottom-[18%]">
        {cards.map((c, i) => (
          <div
            key={c.id}
            className="absolute inset-0 transition-opacity duration-[1200ms] ease-out"
            style={{
              opacity: deck.order[0] === i ? 1 : 0,
              background: `radial-gradient(38% 46% at 50% 48%, color-mix(in oklab, ${c.persona.color} 30%, transparent), transparent 72%)`,
            }}
          />
        ))}
      </div>

      <div
        ref={stage}
        className="relative mx-auto mt-8 h-[calc(var(--card)*1.62)] max-w-[1100px] touch-pan-y [--card:min(56vw,268px)] sm:mt-12 sm:[--card:330px]"
        style={{ perspective: 1500 }}
        onPointerMove={move}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setHovering(true);
        }}
        onPointerLeave={() => {
          setHovering(false);
          px.set(0);
          py.set(0);
        }}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") return;
          swipe.current = { x: e.clientX, y: e.clientY };
          swiped.current = false;
        }}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) {
            swiped.current = true;
            by(dx < 0 ? next : prev)();
          }
        }}
        role="group"
        aria-roledescription="carousel"
        aria-label="Sample Day 100 cards"
      >
        {/* Soft floor light under the deck. */}
        <div
          aria-hidden
          className="absolute inset-x-[18%] bottom-[2%] h-[16%] rounded-[50%]"
          style={{ background: "radial-gradient(closest-side, rgb(30 222 168 / 0.24), rgb(122 94 255 / 0.1) 62%, transparent)" }}
        />
        <div aria-hidden className="orb orb-violet float-orb absolute top-[2%] right-[max(4%,calc(50%-var(--card)*1.3))] size-[44px] text-[4.4px] sm:size-[84px] sm:text-[8.4px]" />
        <div
          aria-hidden
          className="orb orb-mint float-orb absolute bottom-[10%] left-[max(3%,calc(50%-var(--card)*1.32))] size-[40px] text-[4px] [animation-delay:-2.4s] sm:size-[74px] sm:text-[7.4px]"
        />

        {cards.map((c, i) => {
          const place = deck.order.indexOf(i);
          const p = PLACES[Math.min(place, last)];
          const isFront = place === 0;
          const flying = !reduce && deck.flight?.id === i;
          const z = 3 - Math.min(place, 3);

          let animate: TargetAndTransition;
          let transition: Transition;
          if (flying && deck.flight) {
            const from = deck.flight.dir === "next" ? PLACES[0] : PLACES[last];
            const via = [from, OUT, p];
            animate = {
              x: via.map((v) => pct(v.x)),
              y: via.map((v) => pct(v.y)),
              z: via.map((v) => v.z),
              rotateZ: via.map((v) => v.rotateZ),
              rotateY: via.map((v) => v.rotateY),
              scale: via.map((v) => v.scale),
              // Over the deck on the way out, behind it once it's round the side (or the reverse).
              zIndex: deck.flight.dir === "next" ? [4, 4, 0, 0] : [0, 0, 4, 3],
            };
            transition = {
              duration: FLIGHT_S,
              times: [0, 0.44, 1],
              ease: FLIGHT_EASE,
              zIndex: { duration: FLIGHT_S, times: [0, 0.43, 0.44, 1], ease: "linear" },
            };
          } else {
            animate = { x: pct(p.x), y: pct(p.y), z: p.z, rotateZ: p.rotateZ, rotateY: p.rotateY, scale: p.scale, zIndex: z };
            transition = { ...(reduce ? { duration: 0.35 } : SPRING), zIndex: { duration: 0 } };
          }

          return (
            <motion.div
              key={c.id}
              className="absolute top-1/2 left-1/2 -mt-[calc(var(--card)*0.69)] -ml-[calc(var(--card)/2)] w-[var(--card)]"
              initial={false}
              animate={animate}
              transition={transition}
            >
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 160, rotateX: 30 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: 0.1 + place * 0.14, type: "spring", stiffness: 90, damping: 16 }}
                style={{ transformPerspective: 1400 }}
              >
                <div className={reduce ? "" : "deck-float"} style={{ animationDelay: `${-i * 2.1}s`, animationDuration: `${6.2 + i * 0.9}s` }}>
                  <motion.div
                    className="relative"
                    style={isFront && !reduce ? { transformPerspective: 1000, rotateX: tiltX, rotateY: tiltY } : undefined}
                  >
                    {/* The face stays mounted when a card changes places: rebuilding a whole
                        card in the middle of a flight is what made shuffles stutter. Only the
                        empty layer on top changes: a link on the front card, a button behind. */}
                    <HoloFace
                      card={c}
                      today={today}
                      dim={isFront ? 0 : p.dim}
                      play={isFront}
                      glare={isFront ? { x: glareX, y: glareY } : undefined}
                    />
                    {isFront ? (
                      <Link
                        href={`/u/${c.id}`}
                        aria-label={`Watch the ${c.stats.label?.toLowerCase() ?? "sample"} story`}
                        onClick={(e: MouseEvent) => {
                          if (swiped.current) {
                            e.preventDefault();
                            swiped.current = false;
                          }
                        }}
                        className="absolute inset-0 rounded-[calc(var(--card)*0.095)] outline-offset-8"
                      />
                    ) : (
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-hidden
                        onClick={by(place === 1 ? next : prev)}
                        className="absolute inset-0 cursor-pointer rounded-[calc(var(--card)*0.095)]"
                      />
                    )}
                  </motion.div>
                </div>
              </motion.div>
            </motion.div>
          );
        })}
      </div>

      {/* Which card this is, in words, and what you can do with it. */}
      <div className="relative mt-2 flex flex-col items-center text-center sm:mt-4">
        <div className="min-h-[92px] px-6" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={front.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.32 }}
            >
              <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: front.persona.color }}>
                {front.persona.name} · {front.stats.label ?? "Sample"}
              </p>
              <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-mist/70">{front.persona.description}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <button type="button" aria-label="Previous card" onClick={by(prev)} className="deck-arrow">
            <Arrow flip />
          </button>
          <Link
            href={`/u/${front.id}`}
            className="rounded-full bg-mist px-6 py-3 text-sm font-semibold text-void transition hover:bg-white"
          >
            Watch this story →
          </Link>
          <button type="button" aria-label="Next card" onClick={by(next)} className="deck-arrow">
            <Arrow />
          </button>
        </div>
        <div className="mt-4 flex gap-2" aria-hidden>
          {cards.map((c, i) => (
            <span
              key={c.id}
              className="h-1.5 rounded-full transition-all duration-500"
              style={{
                width: deck.order[0] === i ? 22 : 6,
                background: deck.order[0] === i ? c.persona.color : "rgb(243 255 251 / 0.25)",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className={`size-4 ${flip ? "rotate-180" : ""}`} aria-hidden>
      <path d="M4 10h11m-4-4.5L15.5 10 11 14.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * One holographic pass: tinted glass, a foil band that drifts across it, fine foil lines,
 * the persona badge, one big number, and the 100 days as a mosaic that lights up when the
 * card comes to the front.
 */
function HoloFace({
  card,
  today,
  dim,
  play,
  glare,
}: {
  card: DeckCard;
  today: number;
  dim: number;
  play: boolean;
  glare?: { x: MotionValue<string>; y: MotionValue<string> };
}) {
  const hero = heroFor(card, today);
  const tone = card.persona.color;
  return (
    <div className="@container w-full">
      <div className="holo-card flex aspect-[100/138] flex-col rounded-[9.5cqw] px-[7cqw] pt-[7cqw] pb-[6.2cqw] text-mist" style={{ "--tone": tone } as CSSProperties}>
        <div aria-hidden className="holo-foil" style={{ animationPlayState: play ? "running" : "paused" }} />
        <div aria-hidden className="holo-lines" />
        {glare ? <motion.div aria-hidden className="holo-glare" style={{ x: glare.x, y: glare.y }} /> : null}
        <div aria-hidden className="holo-grain" />

        <div className="relative flex items-start justify-between">
          <Wordmark className="text-[7cqw]" />
          <p className="text-right font-mono text-[3cqw] leading-[1.5] tracking-[0.12em] text-white/55">
            SEP 12 — DEC 21
            <br />
            2026
          </p>
        </div>

        <div className="relative mt-[8cqw] flex items-center gap-[4.6cqw]">
          <div className="holo-badge grid size-[21cqw] shrink-0 place-items-center rounded-[6.4cqw]">
            <PixelSvg rows={GLYPHS[card.persona.id]} gap={0.14} className="size-[12.6cqw]" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[3cqw] tracking-[0.2em] text-white/55">PERSONA</p>
            <p className="mt-[1.4cqw] truncate font-display text-[8.6cqw] leading-none font-medium tracking-[-0.035em]">{card.persona.name}</p>
          </div>
        </div>

        <div className="relative mt-auto">
          <p className="holo-number font-display text-[22cqw] leading-[0.86] font-light tracking-[-0.06em]">{hero.value}</p>
          <p className="mt-[3cqw] font-mono text-[3.3cqw] tracking-[0.16em] text-white/75 uppercase">{hero.label}</p>
          <p className="mt-[1.4cqw] truncate text-[3.5cqw] text-white/50">{contextFor(card)}</p>
        </div>

        <div className="relative mt-[7cqw] flex items-end justify-between gap-[4cqw]">
          <DeckDays stats={card.stats} today={today} play={play} />
          <div className="min-w-0 text-right font-mono text-[3.5cqw] leading-[1.5]">
            <p className="truncate font-medium">{whoLabel(card.stats)}</p>
            <p className="text-[3cqw] text-white/50">first 100 days on gno.land</p>
          </div>
        </div>

        {/* Cards further back sit in shade. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-[#02070a] transition-opacity duration-700" style={{ opacity: dim }} />
      </div>
    </div>
  );
}

/** The 100 days as a small mosaic. Its active days pop in, one by one, whenever `play` turns on. */
function DeckDays({ stats, today, play }: { stats: WrappedStats; today: number; play: boolean }) {
  const active = new Set(stats.activeDays);
  const intensity = dayIntensity(stats);
  return (
    <div
      role="img"
      aria-label={`Active on ${daysInWindow(stats.activeDays).length} of gno.land's first 100 days`}
      className="relative grid w-[27cqw] shrink-0 grid-cols-10 gap-[0.7cqw]"
    >
      {Array.from({ length: 100 }, (_, d) => {
        const on = active.has(d);
        const style = {
          "--k": (on ? (intensity.get(d) ?? 0.6) : 0).toFixed(3),
          animationDelay: on && play ? `${420 + (d % 10) * 28 + Math.floor(d / 10) * 42}ms` : undefined,
        } as CSSProperties;
        const cls = on ? `mini-on ${play ? "cell-pop" : ""}` : d > today ? "bg-white/[0.045]" : "bg-white/[0.09]";
        return <span key={d} className={`aspect-square rounded-[22%] ${cls}`} style={style} />;
      })}
    </div>
  );
}
