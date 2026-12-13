"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { setFxChoice, setGrain, useDisplay, type FxChoice } from "@/lib/display";

/**
 * A small sliders button that opens the display settings: film grain on or off, and the
 * effects level (Auto, Full, Lite). "page" sits in the start page header; "story" matches
 * the round glass buttons in the story player, which pauses while the panel is open.
 */
export function DisplayMenu({
  variant = "page",
  onOpenChange,
}: {
  variant?: "page" | "story";
  onOpenChange?: (open: boolean) => void;
}) {
  const { fx, choice, grain } = useDisplay();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const panel = useId();

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const button =
    variant === "story"
      ? "icon-btn"
      : "grid size-10 place-items-center rounded-full bg-white/[0.06] text-mist/75 ring-1 ring-white/15 transition hover:bg-white/[0.12] hover:text-mist";

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        className={button}
        onClick={() => setOpen((o) => !o)}
        aria-label="Display settings"
        aria-expanded={open}
        aria-controls={open ? panel : undefined}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className={variant === "page" ? "size-[18px]" : undefined}
          aria-hidden
        >
          <path d="M4 7h9M19 7h1M4 17h3M13 17h7" />
          <circle cx="16" cy="7" r="2.4" />
          <circle cx="10" cy="17" r="2.4" />
        </svg>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            id={panel}
            role="dialog"
            aria-label="Display settings"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="glass absolute top-full right-0 z-50 mt-3 w-[min(17.5rem,calc(100vw-2rem))] origin-top-right rounded-2xl p-4 text-left text-mist"
            style={{
              // Nearly solid: inside the story frame a backdrop blur can't reach the slide
              // behind the panel, so the panel itself has to hide it to stay readable.
              background: "linear-gradient(160deg, rgb(30 50 46 / 0.95) 0%, rgb(12 22 24 / 0.96) 50%, rgb(14 16 28 / 0.97) 100%)",
              ...(variant === "story" ? { width: "min(17.5rem, calc(var(--u) * 88))" } : null),
            }}
          >
            <p className="font-mono text-[10px] tracking-[0.16em] text-mint-pale/80 uppercase">Display</p>

            <Row label="Film grain">
              <Segmented
                label="Film grain"
                value={grain ? "on" : "off"}
                options={[
                  ["on", "On"],
                  ["off", "Off"],
                ]}
                onChange={(v) => setGrain(v === "on")}
              />
            </Row>

            <Row label="Effects">
              <Segmented
                label="Effects"
                value={choice}
                options={[
                  ["auto", "Auto"],
                  ["full", "Full"],
                  ["lite", "Lite"],
                ]}
                onChange={(v) => setFxChoice(v as FxChoice)}
              />
            </Row>

            <p className="mt-3 text-[12px] leading-relaxed text-mist/60">
              {choice === "auto" ? (
                <>
                  Auto chose <span className="text-mist">{fx === "lite" ? "Lite" : "Full"}</span> after checking how
                  smoothly this device runs.{" "}
                </>
              ) : null}
              Lite keeps the design but drops the live glass blur and floating lights, so older laptops and phones stay
              smooth.
              {fx === "lite" ? " It also hides the film grain, so switch Effects to Full to compare grain on and off." : null}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <span className="text-[13px] font-medium">{label}</span>
      {children}
    </div>
  );
}

function Segmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (value: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full bg-white/[0.06] p-1 ring-1 ring-white/10">
      {options.map(([v, text]) => {
        const on = v === value;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(v)}
            className={`rounded-full px-3 py-1 text-[12px] font-medium transition ${on ? "bg-mint text-void" : "text-mist/70 hover:text-mist"}`}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}
