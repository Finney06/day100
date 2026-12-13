"use client";

import { useSyncExternalStore } from "react";

/**
 * Display settings: how much visual effect this device gets, and the film grain.
 *
 * "full" is the whole look: live glass blur, film grain, floating lights, a 3D glass
 * "100" that keeps moving. "lite" keeps the same design but swaps the costly parts for
 * cheaper equivalents: glass gets a richer fill instead of a live blur of what's behind
 * it, decorative loops stop, the grain goes and the glass "100" only moves when pointed
 * at. Older laptops and phones stay smooth that way.
 *
 * Unless the viewer picks a mode, the site measures its own frame rate on the first page
 * of a visit (see FxProbe) and drops to lite if it can't keep up.
 *
 * The chosen mode lives on <html> as data-fx="full|lite" and data-grain="on|off", set
 * before the first paint by DISPLAY_BOOT, so CSS can switch everything at once.
 */

export type Fx = "full" | "lite";
export type FxChoice = "auto" | Fx;

/** A mode picked in Display settings. Absent means "auto". */
const FX_KEY = "day100:fx";
/** What this device measured, for this visit only: a busy laptop may be fine tomorrow. */
const FX_AUTO_KEY = "day100:fx-auto";
/** "off" hides the film grain. */
const GRAIN_KEY = "day100:grain";
const EVENT = "day100:display";

/** Runs in <head> before the first paint, so the page never flashes the wrong mode. */
export const DISPLAY_BOOT = `(function(){try{var d=document.documentElement,c=localStorage.getItem("${FX_KEY}"),a=sessionStorage.getItem("${FX_AUTO_KEY}");d.dataset.fx=c==="full"||c==="lite"?c:a==="lite"?"lite":"full";d.dataset.grain=localStorage.getItem("${GRAIN_KEY}")==="off"?"off":"on"}catch(e){}})()`;

export interface DisplayState {
  /** The mode in effect. */
  fx: Fx;
  /** What the viewer picked; "auto" follows the measurement. */
  choice: FxChoice;
  /** What the frame-rate check found on this visit, if it has run. */
  measured: Fx | null;
  grain: boolean;
}

const SERVER: DisplayState = { fx: "full", choice: "auto", measured: null, grain: true };

function get(store: "local" | "session", key: string): string | null {
  try {
    return (store === "local" ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function put(store: "local" | "session", key: string, value: string | null) {
  try {
    const s = store === "local" ? localStorage : sessionStorage;
    if (value === null) s.removeItem(key);
    else s.setItem(key, value);
  } catch {
    // Storage blocked (private mode, strict settings): the choice lasts until reload.
  }
}

function asFx(v: string | null): Fx | null {
  return v === "full" || v === "lite" ? v : null;
}

// useSyncExternalStore needs the same object back while nothing has changed.
let cache: DisplayState | null = null;

function snapshot(): DisplayState {
  if (cache) return cache;
  const picked = asFx(get("local", FX_KEY));
  const measured = asFx(get("session", FX_AUTO_KEY));
  cache = {
    fx: picked ?? measured ?? "full",
    choice: picked ?? "auto",
    measured,
    grain: get("local", GRAIN_KEY) !== "off",
  };
  return cache;
}

function apply() {
  cache = null;
  const s = snapshot();
  const root = document.documentElement;
  root.dataset.fx = s.fx;
  root.dataset.grain = s.grain ? "on" : "off";
  window.dispatchEvent(new Event(EVENT));
}

export function setFxChoice(choice: FxChoice) {
  put("local", FX_KEY, choice === "auto" ? null : choice);
  apply();
}

export function setGrain(on: boolean) {
  put("local", GRAIN_KEY, on ? null : "off");
  apply();
}

/** Records the frame-rate check's verdict for this visit. */
export function setMeasured(fx: Fx) {
  put("session", FX_AUTO_KEY, fx);
  apply();
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function useDisplay(): DisplayState {
  return useSyncExternalStore(subscribe, snapshot, () => SERVER);
}

export function useFx(): Fx {
  return useDisplay().fx;
}

/** For code outside React (the WebGL scenes): the mode now, and a way to hear changes. */
export function currentFx(): Fx {
  return document.documentElement.dataset.fx === "lite" ? "lite" : "full";
}

export function onFxChange(listener: (fx: Fx) => void): () => void {
  const on = () => listener(currentFx());
  window.addEventListener(EVENT, on);
  return () => window.removeEventListener(EVENT, on);
}
