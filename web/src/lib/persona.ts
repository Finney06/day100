import { gnolandDay } from "./gnoland";
import type { GlyphId } from "./pixels";
import type { WrappedStats } from "./stats";

export interface Persona {
  id: GlyphId;
  name: string;
  description: string;
  /** Slide background and accent. */
  color: string;
}

export const PERSONAS: Record<GlyphId, Persona> = {
  pioneer: {
    id: "pioneer",
    name: "The Pioneer",
    description: "You showed up in gno.land's first week, before there was a map.",
    color: "#FFB092",
  },
  architect: {
    id: "architect",
    name: "The Architect",
    description: "You don't just visit gno.land. You build the rooms other people walk into.",
    color: "#5EF2C2",
  },
  regular: {
    id: "regular",
    name: "The Regular",
    description: "Same tavern, same stool, night after night. gno.land knows your name.",
    color: "#FF9EC4",
  },
  explorer: {
    id: "explorer",
    name: "The Explorer",
    description: "Every door, every realm. You've tried more apps than almost anyone.",
    color: "#9FD8FF",
  },
  nightowl: {
    id: "nightowl",
    name: "The Night Owl",
    description: "Your best work happens after midnight. The blocks never sleep, and neither do you.",
    color: "#8F7BFF",
  },
  newcomer: {
    id: "newcomer",
    name: "The Newcomer",
    description: "Your story starts now. Every name on gno.land began with one transaction.",
    color: "#C2FBE7",
  },
  wanderer: {
    id: "wanderer",
    name: "The Wanderer",
    description: "You drift in, leave a mark, drift out. A little mysterious. We like that.",
    color: "#FFD39A",
  },
};

/**
 * One persona per card, picked by fixed rules (no randomness), checked in this order.
 * The README lists the same rules, so anyone can see why they got theirs.
 */
export function pickPersona(s: WrappedStats, localBusiestHour: number | null): Persona {
  if (s.txCount < 3) return PERSONAS.newcomer;
  if (s.firstMove && gnolandDay(s.firstMove.time) <= 6 && s.txCount >= 10) return PERSONAS.pioneer;
  if (s.packages.length >= 3 || s.linesOfGno >= 800) return PERSONAS.architect;
  if (s.longestStreak >= 5 || s.activeDays.length >= 15) return PERSONAS.regular;
  if (s.appsUsed >= 5) return PERSONAS.explorer;
  if (localBusiestHour !== null && localBusiestHour < 5 && s.txCount >= 10) return PERSONAS.nightowl;
  return PERSONAS.wanderer;
}
