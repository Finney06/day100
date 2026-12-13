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
    const t = setTimeout(() => setToast(null), 3400);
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
        <div className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--u)*24)] z-40 flex justify-center px-6" aria-live="polite">
          <AnimatePresence>
            {toast ? (
              <motion.p
                key={toast}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="glass t-body rounded-full px-5 py-3 text-center font-medium text-white"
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
