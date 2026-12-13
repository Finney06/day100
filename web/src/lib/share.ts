// Signed snapshots of a story card, carried in share links as ?s=…, so a link preview on
// X, WhatsApp or Telegram can show the sharer's real numbers without reading the chain again
// (crawlers give up long before a full read finishes).
//
// The server signs each snapshot with SHARE_SECRET (HMAC-SHA256, cut to 64 bits) and binds it
// to the name or address in the link, so nobody can put made-up numbers, or someone else's,
// on a Day 100 preview. Without the secret, links still work and previews fall back to a
// generic image. The token is binary-packed to keep share links short (about 60 characters).

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { appName, gnolandDay } from "./gnoland";
import type { GlyphId } from "./pixels";
import { dayIntensity, type WrappedStats } from "./stats";
import { daysInWindow } from "./story";

export interface ShareCard {
  persona: GlyphId;
  /** gno.land's age in days when the card was made. */
  today: number;
  /** gno.land day of the first move; negative means before launch. */
  firstDay: number | null;
  tx: number;
  /** Shipped packages: `a` and `b` are packages and lines of Gno, else realms used and active days. */
  builder: boolean;
  a: number;
  b: number;
  /** The most-used realm, short name; when there's none, the longest streak is shown. */
  top: string | null;
  streak: number;
  /** Busiest hour in the sharer's own time zone. */
  peak: number | null;
  /** Arrival rank on mainnet, for newcomer cards. */
  rank: number | null;
  /** Days 0-99: 0 = quiet, 1-3 = active, brighter on busier days. */
  grid: number[];
}

// Never reorder: a persona's position is its code in links already shared.
const PERSONA_CODES: GlyphId[] = ["pioneer", "architect", "regular", "explorer", "nightowl", "newcomer", "wanderer"];
const VERSION = 1;
const TAG_BYTES = 8;
const MAX_TOP_BYTES = 32;
const MAX_TOKEN_CHARS = 160;
const TOKEN_RE = /^[A-Za-z0-9_-]+$/;

export function cardFromStats(s: WrappedStats, peak: number | null, persona: GlyphId, today: number): ShareCard {
  const builder = s.packages.length > 0;
  const intensity = dayIntensity(s);
  const active = new Set(daysInWindow(s.activeDays));
  return {
    persona,
    today,
    firstDay: s.firstMove ? gnolandDay(s.firstMove.time) : null,
    tx: s.txCount,
    builder,
    a: builder ? s.packages.length : s.appsUsed,
    b: builder ? s.linesOfGno : active.size,
    top: s.topApps[0] ? appName(s.topApps[0].path, true) : null,
    streak: s.longestStreak,
    peak,
    rank: s.standing?.rank ?? null,
    grid: Array.from({ length: 100 }, (_, day) => {
      if (!active.has(day)) return 0;
      const k = intensity.get(day) ?? 0.6;
      return k < 0.34 ? 1 : k < 0.67 ? 2 : 3;
    }),
  };
}

/** The token for a share link, or null when this server has no secret to sign with. */
export function sealShare(who: string, card: ShareCard): string | null {
  const key = secret();
  if (!key) return null;
  const payload = encode(card);
  return Buffer.concat([payload, tag(key, norm(who), payload)]).toString("base64url");
}

/** The card a share link carries, or null if the token is missing, damaged or not for `who`. */
export function openShare(who: string, token: string | null | undefined): ShareCard | null {
  const key = secret();
  if (!key || !token || token.length > MAX_TOKEN_CHARS || !TOKEN_RE.test(token)) return null;
  const raw = Buffer.from(token, "base64url");
  if (raw.length <= TAG_BYTES) return null;
  const payload = raw.subarray(0, raw.length - TAG_BYTES);
  const given = raw.subarray(raw.length - TAG_BYTES);
  if (!timingSafeEqual(given, tag(key, norm(who), payload))) return null;
  try {
    return decode(payload);
  } catch {
    return null;
  }
}

const norm = (who: string) => who.trim().toLowerCase().replace(/^@/, "");

function tag(key: Buffer, who: string, payload: Buffer): Buffer {
  return createHmac("sha256", key).update(`day100/share/v${VERSION}\n${who}\n`).update(payload).digest().subarray(0, TAG_BYTES);
}

function secret(): Buffer | null {
  const configured = process.env.SHARE_SECRET;
  if (configured && configured.length >= 32) return Buffer.from(configured);
  if (process.env.NODE_ENV === "production") return null;
  // Local development: one random key per server process, shared by every route.
  const g = globalThis as { __day100ShareKey?: Buffer };
  g.__day100ShareKey ??= randomBytes(32);
  return g.__day100ShareKey;
}

// ---------- Packing ----------

const FLAG_BUILDER = 1;
const FLAG_FIRST = 2;
const FLAG_TOP = 4;
const FLAG_PEAK = 8;
const FLAG_RANK = 16;

function encode(c: ShareCard): Buffer {
  const out: number[] = [];
  const u8 = (n: number) => out.push(Math.max(0, Math.min(255, Math.round(n))));
  const varint = (n: number) => {
    let v = Math.max(0, Math.floor(n));
    while (v >= 0x80) {
      out.push((v % 0x80) | 0x80);
      v = Math.floor(v / 0x80);
    }
    out.push(v);
  };
  const flags =
    (c.builder ? FLAG_BUILDER : 0) |
    (c.firstDay !== null ? FLAG_FIRST : 0) |
    (c.top ? FLAG_TOP : 0) |
    (c.peak !== null ? FLAG_PEAK : 0) |
    (c.rank !== null ? FLAG_RANK : 0);
  u8(VERSION);
  u8(flags);
  u8(Math.max(0, PERSONA_CODES.indexOf(c.persona)));
  u8(c.today);
  if (c.firstDay !== null) varint(c.firstDay >= 0 ? c.firstDay * 2 : -c.firstDay * 2 - 1);
  varint(c.tx);
  varint(c.a);
  varint(c.b);
  if (c.top) {
    const bytes = utf8Prefix(c.top, MAX_TOP_BYTES);
    u8(bytes.length);
    out.push(...bytes);
  } else {
    varint(c.streak);
  }
  if (c.peak !== null) u8(c.peak);
  if (c.rank !== null) varint(c.rank);
  for (let i = 0; i < 100; i += 4) {
    out.push(c.grid.slice(i, i + 4).reduce((byte, level, j) => byte | ((level & 3) << (j * 2)), 0));
  }
  return Buffer.from(out);
}

function decode(b: Buffer): ShareCard {
  let at = 0;
  const u8 = () => {
    if (at >= b.length) throw new Error("short");
    return b[at++];
  };
  const varint = () => {
    let v = 0;
    for (let scale = 1; ; scale *= 0x80) {
      const byte = u8();
      v += (byte & 0x7f) * scale;
      if (byte < 0x80) return v;
      if (scale > 2 ** 35) throw new Error("long");
    }
  };
  if (u8() !== VERSION) throw new Error("version");
  const flags = u8();
  const persona = PERSONA_CODES[u8()];
  if (!persona) throw new Error("persona");
  const today = u8();
  const z = flags & FLAG_FIRST ? varint() : null;
  const firstDay = z === null ? null : z % 2 === 0 ? z / 2 : -(z + 1) / 2;
  const tx = varint();
  const a = varint();
  const b2 = varint();
  let top: string | null = null;
  let streak = 0;
  if (flags & FLAG_TOP) {
    const len = u8();
    if (len > MAX_TOP_BYTES || at + len > b.length) throw new Error("top");
    top = b.subarray(at, at + len).toString("utf8");
    at += len;
  } else {
    streak = varint();
  }
  const peak = flags & FLAG_PEAK ? u8() : null;
  if (peak !== null && peak > 23) throw new Error("peak");
  const rank = flags & FLAG_RANK ? varint() : null;
  const grid: number[] = [];
  for (let i = 0; i < 25; i++) {
    const byte = u8();
    for (let j = 0; j < 4; j++) grid.push((byte >> (j * 2)) & 3);
  }
  if (at !== b.length) throw new Error("trailing");
  return { persona, today, firstDay, tx, builder: Boolean(flags & FLAG_BUILDER), a, b: b2, top, streak, peak, rank, grid };
}

/** The longest prefix of `text` that fits in `max` UTF-8 bytes without splitting a character. */
function utf8Prefix(text: string, max: number): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const bytes = [...Buffer.from(ch, "utf8")];
    if (out.length + bytes.length > max) break;
    out.push(...bytes);
  }
  return out;
}
