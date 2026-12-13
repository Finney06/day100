"use client";

import { useEffect } from "react";
import { setMeasured, useDisplay } from "@/lib/display";

/** How long to watch, and the bar to stay in full effects. */
const WATCH_MS = 2400;
const MIN_FPS = 45;
/** More than this share of frames over 40 ms reads as stutter even if the average is fine. */
const MAX_SLOW_SHARE = 0.2;

/**
 * Checks once per visit whether this device keeps the full effects smooth. Shortly after
 * the page loads (while its opening animations run), it watches the frame rate for a
 * couple of seconds; below MIN_FPS, or with frequent long frames, the visit switches to
 * lite effects. A mode picked in Display settings skips the check.
 */
export function FxProbe() {
  const { choice, measured } = useDisplay();
  const needed = choice === "auto" && measured === null;

  useEffect(() => {
    if (!needed) return;
    let raf = 0;
    let wait: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const watch = () => {
      // A hidden tab doesn't draw frames; measure on a later visit instead.
      if (document.hidden) return;
      const gaps: number[] = [];
      let last = performance.now();
      const start = last;
      const tick = (t: number) => {
        if (stopped || document.hidden) return;
        gaps.push(t - last);
        last = t;
        if (t - start < WATCH_MS) {
          raf = requestAnimationFrame(tick);
          return;
        }
        const fps = gaps.length / ((t - start) / 1000);
        const slow = gaps.filter((g) => g > 40).length / gaps.length;
        setMeasured(fps < MIN_FPS || slow > MAX_SLOW_SHARE ? "lite" : "full");
      };
      raf = requestAnimationFrame(tick);
    };
    // Let loading settle first: fonts, the first paint of the 3D scene.
    const begin = () => {
      wait = setTimeout(watch, 1200);
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      if (wait) clearTimeout(wait);
      window.removeEventListener("load", begin);
    };
  }, [needed]);

  return null;
}
