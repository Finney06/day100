"use client";

import { useEffect } from "react";

/**
 * Pauses the looping animations inside each [data-offscreen-pause] block while it's off
 * screen, and resumes them on the way back. Glows, sweeps and floats below the fold would
 * otherwise keep the graphics chip busy on every frame, which a modest laptop feels as
 * stutter everywhere on the page.
 */
export function OffscreenPause() {
  useEffect(() => {
    const blocks = [...document.querySelectorAll<HTMLElement>("[data-offscreen-pause]")];
    if (blocks.length === 0 || typeof IntersectionObserver === "undefined") return;
    const held = new WeakMap<Element, Animation[]>();
    const timers: number[] = [];

    const pause = (el: HTMLElement) => {
      // Marks the block too: a CSS rule holds any loop that starts while it's off screen.
      el.dataset.idle = "";
      const list = held.get(el) ?? [];
      for (const a of el.getAnimations({ subtree: true })) {
        if (a.playState === "running" && isLoop(a)) {
          a.pause();
          list.push(a);
        }
      }
      held.set(el, list);
    };
    const resume = (el: HTMLElement) => {
      delete el.dataset.idle;
      for (const a of held.get(el) ?? []) if (a.playState === "paused") a.play();
      held.set(el, []);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) {
            resume(el);
          } else {
            pause(el);
            // Loops that start just after hydration miss the first pass.
            timers.push(window.setTimeout(() => "idle" in el.dataset && pause(el), 1500));
          }
        }
      },
      { rootMargin: "160px 0px" },
    );
    for (const b of blocks) io.observe(b);
    return () => {
      io.disconnect();
      for (const t of timers) window.clearTimeout(t);
    };
  }, []);
  return null;
}

/** Only endless loops: one-off entrances are left to finish. */
function isLoop(a: Animation) {
  return a.effect?.getTiming().iterations === Infinity;
}
