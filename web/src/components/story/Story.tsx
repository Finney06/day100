"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { gnolandDay } from "@/lib/gnoland";
import { pickPersona } from "@/lib/persona";
import type { WrappedStats } from "@/lib/stats";
import { localHistogram, peakHour, whoLabel } from "@/lib/story";
import { buildSlides } from "./slides";
import { StoryPlayer } from "./StoryPlayer";

/**
 * One address's Day 100 story. Rendered in the browser only, because it depends on the
 * viewer's clock and time zone (gno.land's age today, their busiest local hour).
 */
export function Story({ stats }: { stats: WrappedStats }) {
  const [toast, setToast] = useState<string | null>(null);

  const view = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      today: gnolandDay(new Date()),
      offset: -new Date().getTimezoneOffset() / 60,
      slide: Number(params.get("slide") ?? 1) - 1,
      paused: params.get("paused") === "1",
    };
  }, []);

  const localHist = useMemo(() => localHistogram(stats.hourHistogramUTC, view.offset), [stats, view.offset]);
  const peak = useMemo(() => peakHour(localHist), [localHist]);
  const persona = useMemo(() => pickPersona(stats, peak), [stats, peak]);
  const notify = useCallback((message: string) => setToast(message), []);

  useEffect(() => {
    if (!toast) return;
    // Longer messages stay up longer, so there's time to read them.
    const t = setTimeout(() => setToast(null), Math.min(7000, 2600 + toast.length * 35));
    return () => clearTimeout(t);
  }, [toast]);

  const slides = useMemo(
    () => buildSlides({ stats, persona, today: view.today, peak, localHist, notify }),
    [stats, persona, view.today, peak, localHist, notify],
  );

  return (
    <StoryPlayer
      slides={slides}
      title={whoLabel(stats)}
      day={`DAY ${Math.min(Math.max(view.today, 0), 100)}`}
      initialIndex={Number.isFinite(view.slide) ? view.slide : 0}
      initiallyPaused={view.paused}
      overlay={
        // Under the progress bars, never over the card's buttons.
        <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--u)*21)] z-40 flex justify-center px-[calc(var(--u)*5)]" aria-live="polite">
          <AnimatePresence>
            {toast ? (
              <motion.p
                key={toast}
                initial={{ opacity: 0, y: -10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                // Nearly solid: a blur can't reach the slide behind it inside the story frame.
                className="t-body max-w-full rounded-2xl px-5 py-3 text-center font-medium text-white"
                style={{
                  background: "linear-gradient(160deg, rgb(30 50 46 / 0.96) 0%, rgb(12 22 24 / 0.97) 55%, rgb(14 16 28 / 0.98) 100%)",
                  boxShadow: "inset 0 1px 0 rgb(255 255 255 / 0.14), inset 0 0 0 1px rgb(255 255 255 / 0.09), 0 18px 40px -18px rgb(0 0 0 / 0.8)",
                }}
              >
                {toast}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      }
    />
  );
}
