"use client";

import { useInView, useReducedMotion } from "motion/react";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { fmt, plural } from "@/lib/story";
import { type City, createCity } from "./cityCanvas";

const LAUNCH = Date.UTC(2026, 8, 12);
const dateOf = (day: number) =>
  new Date(LAUNCH + day * 86_400_000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/**
 * gno.land mainnet's first 100 days as a city of glass towers: one per day, taller on days
 * with more transactions, rising in order as the section comes into view. Point at a tower
 * (or tap it) to read its day; days still to come are flat glass tiles.
 */
export function NetworkCity({ days, today }: { days: number[]; today: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useInView(ref, { once: true, amount: 0.35 });
  const top = Math.max(1, ...days);
  const busiest = days.indexOf(top);
  const [focus, setFocus] = useState<number | null>(null);
  const day = focus ?? busiest;
  const total = days.reduce((a, b) => a + b, 0);

  // The drawing lives outside React: it changes on every frame while something moves.
  const city = useRef<City | null>(null);
  const risen = useRef(false);
  const plate = useRef<HTMLDivElement>(null);
  const mark = useRef<SVGPolygonElement>(null);
  /** Where the pointer last was, in box px, while it's over the city. */
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const wasTurning = useRef(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const c = createCity(el, {
      days,
      today,
      top,
      // Keep the CSS overlays lined up with the canvas, without a React render per frame.
      onView: ({ turn, tilt, scale, today: outline, turning }) => {
        if (plate.current) plate.current.style.transform = `scale(${scale}) rotateX(${tilt}deg) rotateZ(${turn}deg)`;
        mark.current?.setAttribute("points", outline ? outline.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ") : "");
        // While the board tips under a still pointer, keep reading the tower beneath it.
        const p = pointer.current;
        if (p && (turning || wasTurning.current)) {
          const hit = city.current?.hit(p.x, p.y) ?? null;
          if (hit !== null) setFocus(hit);
        }
        wasTurning.current = turning;
      },
    });
    city.current = c;
    if (risen.current) c.rise(true);
    return () => {
      c.destroy();
      city.current = null;
    };
  }, [days, today, top]);

  useEffect(() => {
    if (!shown && !reduce) return;
    risen.current = true;
    city.current?.rise(Boolean(reduce));
  }, [shown, reduce]);

  useEffect(() => {
    city.current?.setFocus(focus);
  }, [focus]);

  function point(e: PointerEvent<HTMLDivElement>) {
    const c = city.current;
    if (!c) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    pointer.current = { x, y };
    // The board turns and tips toward the pointer (a mouse as it moves, a finger on each
    // tap), so the back rows behind the tallest towers can be reached too. With reduced
    // motion it moves straight there instead of gliding.
    if (e.pointerType === "mouse" || e.type === "pointerdown") c.lean((x / r.width) * 2 - 1, (y / r.height) * 2 - 1, Boolean(reduce));
    const hit = c.hit(x, y);
    if (hit !== null) setFocus(hit);
  }

  return (
    <div ref={ref} className="relative">
      <div
        role="img"
        aria-label={`gno.land mainnet's first ${Math.min(today + 1, 100)} days as glass towers: ${fmt(total)} transactions, the busiest on Day ${busiest} with ${fmt(top)}.`}
        className="relative mx-auto aspect-[1/0.86] w-full max-w-[560px] touch-pan-y"
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={(e) => {
          // A finger "leaves" right after every tap: keep the view it asked for.
          if (e.pointerType !== "mouse") return;
          pointer.current = null;
          city.current?.lean(0, 0);
          setFocus(null);
        }}
      >
        {/* Under the canvas: the band of light that crosses the plate now and then. It is
            plain CSS turned to match the canvas's view, so the compositor moves it and the
            canvas never redraws for it. */}
        <div style={{ perspective: 2400 }} className="pointer-events-none absolute inset-0" aria-hidden>
          <div ref={plate} className="absolute inset-x-[15%] top-[9%] aspect-square" style={{ transform: "rotateX(56deg) rotateZ(-40deg)" }}>
            <div className="absolute -inset-[6%] overflow-hidden rounded-[30px]">
              {!reduce && <div className="city-sweep absolute inset-y-0 -left-1/2 w-1/3" />}
            </div>
          </div>
        </div>
        <canvas ref={canvas} aria-hidden className="pointer-events-none absolute -inset-[15%] size-[130%]" />
        {/* Over it: today's roof, pulsing, the same way. */}
        <svg aria-hidden className="city-today pointer-events-none absolute inset-0 size-full overflow-visible">
          <polygon ref={mark} fill="rgb(255 255 255 / 0.14)" stroke="rgb(255 255 255 / 0.95)" strokeWidth={1.5} strokeLinejoin="round" />
        </svg>
      </div>

      <div className="mx-auto mt-2 flex max-w-[460px] items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3.5" aria-live="polite">
        <div className="min-w-0">
          <p className="kicker text-[14px]">
            Day {day} · {dateOf(day)}
            {day === busiest ? " · busiest" : day === today ? " · today" : ""}
          </p>
          <p className="mt-1 font-display text-2xl leading-none tracking-[-0.03em]">
            {fmt(days[day] ?? 0)} <span className="text-base text-mist/55">{plural(days[day] ?? 0, "transaction")}</span>
          </p>
        </div>
        <p className="shrink-0 text-right text-[12.5px] leading-snug text-mist/45">
          <span className="pointer-coarse:hidden">Point at a tower</span>
          <span className="hidden pointer-coarse:inline">Tap a tower</span>
          <br />
          to read its day
        </p>
      </div>
    </div>
  );
}
