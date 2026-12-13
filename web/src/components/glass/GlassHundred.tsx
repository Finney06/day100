"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { CssHundred } from "./CssHundred";

/** The 3D glass "100", loaded only in the browser (three.js needs WebGL). */
const Scene = dynamic(() => import("./GlassHundredScene"), { ssr: false });

/**
 * The plain "100" shows straight away, with the page, so nothing pops in late. The 3D glass
 * one loads behind it and fades in over it; the plain one stays only if WebGL is missing.
 */
export function GlassHundred({ variant = "slide", className = "" }: { variant?: "slide" | "hero"; className?: string }) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <div aria-hidden className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ${shown ? "opacity-0" : "opacity-100"} ${className}`}>
        <CssHundred variant={variant} />
      </div>
      <Scene variant={variant} className={className} onShow={setShown} />
    </>
  );
}
