"use client";

import dynamic from "next/dynamic";

/** The 3D glass "100", loaded only in the browser (three.js needs WebGL). */
export const GlassHundred = dynamic(() => import("./GlassHundredScene"), { ssr: false });
