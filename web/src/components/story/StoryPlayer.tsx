"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { DisplayMenu } from "@/components/DisplayMenu";
import { Backdrop, MOODS, type MoodId } from "@/components/glass/Backdrop";
import { useFx } from "@/lib/display";

export interface SlideControls {
  replay: () => void;
}

export interface SlideDef {
  id: string;
  /** Read out to screen readers when the slide changes. */
  label: string;
  /** Lighting for this slide; the background glides between moods. */
  mood: MoodId;
  /** Optional colour for the main light pool (the persona slide uses the persona's colour). */
  tint?: string;
  /** Seconds before moving on by itself. Null waits for the viewer. */
  duration: number | null;
  /** Slides with buttons don't get the tap-to-advance layer. */
  interactive?: boolean;
  render: (controls: SlideControls) => ReactNode;
}

const GLIDE = [0.22, 1, 0.36, 1] as const;

/** The page behind the 9:16 frame: a soft light in the current mood's main colour. */
export function StoryStage({ mood, children }: { mood: MoodId; children: ReactNode }) {
  const glow = MOODS[mood].glows[0].color;
  return (
    <main className="story-stage">
      {/* A soft gradient light, not a blurred circle: a blur this size is redrawn on every
          frame of a colour change. Moods crossfade, which only touches opacity. */}
      <AnimatePresence initial={false}>
        <motion.div
          key={glow}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 -z-10 aspect-square w-[min(150vw,1500px)] -translate-x-1/2 -translate-y-1/2"
          style={{ background: `radial-gradient(closest-side, ${glow}, transparent)` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.22 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </AnimatePresence>
      {children}
    </main>
  );
}

/** The small glass pill under the progress bars: who this story is about, and today's day. */
export function WhoChip({ title, day }: { title: string; day: string }) {
  return (
    <div className="glass flex h-[calc(var(--u)*10.3)] min-w-0 items-center gap-[calc(var(--u)*2.4)] rounded-full pr-[calc(var(--u)*4.4)] pl-[calc(var(--u)*1.3)]">
      <span className="orb orb-mint size-[calc(var(--u)*7.7)] shrink-0 text-[calc(var(--u)*0.77)]" aria-hidden />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[calc(var(--u)*3.7)] leading-[1.25] font-semibold">{title}</span>
        <span className="font-mono text-[calc(var(--u)*2.5)] leading-[1.3] tracking-[0.12em] opacity-65">{day}</span>
      </span>
    </div>
  );
}

export function StoryPlayer({
  slides,
  title,
  day,
  overlay,
  initialIndex = 0,
  initiallyPaused = false,
}: {
  slides: SlideDef[];
  /** Who the story is about: "@name", a short address, or "Sample builder". */
  title: string;
  /** Today's gno.land day, for the chip: "DAY 91". */
  day: string;
  overlay?: ReactNode;
  initialIndex?: number;
  initiallyPaused?: boolean;
}) {
  const reduce = useReducedMotion();
  const lite = useFx() === "lite";
  const [index, setIndex] = useState(() => Math.min(Math.max(initialIndex, 0), slides.length - 1));
  const [dir, setDir] = useState(1);
  const [run, setRun] = useState(0);
  const [userPaused, setUserPaused] = useState(initiallyPaused);
  const [holding, setHolding] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const press = useRef<{ x: number; y: number; t: number } | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const slide = slides[index];
  const paused = userPaused || holding || hidden || menuOpen;

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(slides.length - 1, to));
      if (next === index) return;
      setDir(next > index ? 1 : -1);
      setIndex(next);
    },
    [index, slides.length],
  );

  const replay = useCallback(() => {
    setDir(1);
    setIndex(0);
    setRun((r) => r + 1);
    setUserPaused(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select")) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(index + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(index - 1);
      } else if (e.key === " " && !target?.closest("button, a")) {
        e.preventDefault();
        setUserPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(
    () => () => {
      if (holdTimer.current) clearTimeout(holdTimer.current);
    },
    [],
  );

  // Tap the left third to go back, anywhere else to go on. Hold to pause. Swipe works too.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    press.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    holdTimer.current = setTimeout(() => setHolding(true), 220);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    setHolding(false);
    const p = press.current;
    press.current = null;
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      go(index + (dx < 0 ? 1 : -1));
    } else if (performance.now() - p.t < 260 && Math.hypot(dx, dy) < 12) {
      const rect = e.currentTarget.getBoundingClientRect();
      go((e.clientX - rect.left) / rect.width < 0.32 ? index - 1 : index + 1);
    }
  };
  const onPointerCancel = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    press.current = null;
    setHolding(false);
  };

  // Slides glide through depth: the new one swings in from the side, the old one turns
  // away and sinks back, like panes of glass on a carousel. Lite effects slide flat, which
  // a slower graphics chip can keep smooth.
  const variants = lite && !reduce ? {
    enter: (d: number) => ({ opacity: 0, x: d > 0 ? "14%" : "-14%" }),
    center: { opacity: 1, x: "0%", transition: { duration: 0.55, ease: GLIDE } },
    exit: (d: number) => ({ opacity: 0, x: d > 0 ? "-10%" : "10%", transition: { duration: 0.35, ease: "easeIn" as const } }),
  } : {
    enter: (d: number) =>
      reduce ? { opacity: 0 } : { opacity: 0, x: d > 0 ? "38%" : "-38%", rotateY: d > 0 ? -32 : 32, z: -180, scale: 0.96 },
    center: {
      opacity: 1,
      x: "0%",
      rotateY: 0,
      z: 0,
      scale: 1,
      transition: reduce ? { duration: 0.3 } : { duration: 1.05, ease: GLIDE },
    },
    exit: (d: number) =>
      reduce
        ? { opacity: 0, transition: { duration: 0.3 } }
        : {
            opacity: 0,
            x: d > 0 ? "-30%" : "30%",
            rotateY: d > 0 ? 26 : -26,
            z: -320,
            scale: 0.92,
            transition: { duration: 0.75, ease: [0.55, 0, 0.75, 0.2] as const },
          },
  };

  return (
    <StoryStage mood={slide.mood}>
      <div className="flex items-center gap-8">
        {/* On wide screens the sides of the stage carry the controls a phone gets by tapping. */}
        <SideButton side="prev" disabled={index === 0} onClick={() => go(index - 1)} />
        <div className="story-frame" role="region" aria-roledescription="story" aria-label={`Day 100 story for ${title}`}>
          <Backdrop mood={slide.mood} tint={slide.tint} />

          <div className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
            <AnimatePresence initial={false} custom={dir}>
              <motion.section
                key={`${slide.id}-${run}`}
                custom={dir}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                className="absolute inset-0"
                style={{ backfaceVisibility: "hidden" }}
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${slides.length}: ${slide.label}`}
              >
                {slide.render({ replay })}
              </motion.section>
            </AnimatePresence>
          </div>

          {!slide.interactive ? (
            <div
              className="absolute inset-0 z-20 touch-none"
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerCancel}
              onPointerLeave={onPointerCancel}
              onContextMenu={(e) => e.preventDefault()}
              aria-hidden
            />
          ) : null}

          <header className="pointer-events-none absolute inset-x-0 top-0 z-30 px-[calc(var(--u)*5.1)] pt-[calc(var(--u)*3.6)]">
            <nav aria-label="Slides" className="pointer-events-auto flex gap-[calc(var(--u)*1)]">
              {slides.map((s, i) => {
                const current = i === index;
                const style =
                  i < index || (current && s.duration === null)
                    ? { transform: "scaleX(1)" }
                    : i > index
                      ? { transform: "scaleX(0)" }
                      : {
                          animation: `story-fill ${s.duration}s linear forwards`,
                          animationPlayState: paused ? "paused" : "running",
                        };
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`Slide ${i + 1}: ${s.label}`}
                    aria-current={current ? "step" : undefined}
                    className="-my-2.5 flex-1 py-2.5"
                  >
                    <span className="block h-[max(2px,calc(var(--u)*0.77))] overflow-hidden rounded-full bg-white/20">
                      <span
                        key={current ? `${index}-${run}` : "idle"}
                        className="block h-full w-full origin-left rounded-full bg-white shadow-[0_0_8px_rgb(255_255_255/0.6)]"
                        style={style}
                        onAnimationEnd={current ? () => go(index + 1) : undefined}
                      />
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="mt-[calc(var(--u)*3.4)] flex items-center justify-between gap-3">
              <WhoChip title={title} day={day} />
              <div className="pointer-events-auto flex shrink-0 items-center gap-[calc(var(--u)*2)]">
                <DisplayMenu variant="story" onOpenChange={setMenuOpen} />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setUserPaused((p) => !p)}
                  aria-label={userPaused ? "Play" : "Pause"}
                  aria-pressed={userPaused}
                >
                  {userPaused ? <PlayIcon /> : <PauseIcon />}
                </button>
                <Link href="/" className="icon-btn" aria-label="Close and go to the start page">
                  <CloseIcon />
                </Link>
              </div>
            </div>
          </header>

          {overlay}

          <p className="sr-only" aria-live="polite">
            {`Slide ${index + 1} of ${slides.length}: ${slide.label}${paused ? ", paused" : ""}`}
          </p>
        </div>
        <div className="hidden w-14 flex-col items-center gap-4 lg:flex">
          <SideButton side="next" disabled={index === slides.length - 1} onClick={() => go(index + 1)} />
          <p className="font-mono text-[11px] tracking-[0.14em] text-mist/45 tabular-nums" aria-hidden>
            {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </p>
        </div>
      </div>
    </StoryStage>
  );
}

/** A round glass arrow beside the frame, for mouse users on wide screens. */
function SideButton({ side, disabled, onClick }: { side: "prev" | "next"; disabled: boolean; onClick: () => void }) {
  const next = side === "next";
  const button = (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={next ? "Next slide (right arrow)" : "Previous slide (left arrow)"}
      title={next ? "Next (→)" : "Previous (←)"}
      className="glass grid size-14 place-items-center rounded-full text-mist transition hover:scale-105 hover:text-mint active:scale-95 disabled:pointer-events-none disabled:opacity-30"
    >
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={next ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
      </svg>
    </button>
  );
  return next ? button : <div className="hidden w-14 justify-center lg:flex">{button}</div>;
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="6" y="4.5" width="4" height="15" rx="1.2" />
      <rect x="14" y="4.5" width="4" height="15" rx="1.2" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M7 4.8v14.4a1 1 0 0 0 1.5.86l11.6-7.2a1 1 0 0 0 0-1.72L8.5 3.94A1 1 0 0 0 7 4.8Z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
