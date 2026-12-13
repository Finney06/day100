"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { CssHundred } from "./CssHundred";

/** The 3D glass "100", loaded only in the browser (three.js needs WebGL). */
const load = () => import("./GlassHundredScene");
// Start fetching the 3D scene as soon as this file runs, not when React first renders it.
if (typeof window !== "undefined") void load();
const Scene = dynamic(load, { ssr: false });

/**
 * While the 3D glass "100" loads, a soft mint and violet glow holds its place, so the
 * space never looks empty and the glass fades in out of the light. The flat "100" shows
 * only on devices that can't draw 3D at all.
 */
export function GlassHundred({ variant = "slide", className = "" }: { variant?: "slide" | "hero"; className?: string }) {
  const [state, setState] = useState<"loading" | "shown" | "failed">("loading");
  const glowTop = variant === "hero" ? "50%" : "30%";
  return (
    <>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ${state === "loading" ? "opacity-100" : "opacity-0"} ${className}`}
      >
        <div
          className="absolute left-1/2 aspect-[2/1] w-[62%] -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full blur-3xl"
          style={{ top: glowTop, background: "radial-gradient(closest-side at 30% 50%, rgb(94 242 194 / 0.35), transparent), radial-gradient(closest-side at 72% 50%, rgb(140 120 255 / 0.32), transparent)" }}
        />
      </div>
      {state === "failed" ? (
        <div aria-hidden className={`pointer-events-none absolute inset-0 ${className}`}>
          <CssHundred variant={variant} />
        </div>
      ) : null}
      <Scene variant={variant} className={className} onShow={(ok) => setState(ok ? "shown" : "failed")} />
    </>
  );
}
