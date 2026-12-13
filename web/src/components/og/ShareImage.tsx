// The 1200x630 link-preview images, drawn by next/og (Satori): flexbox and inline styles only,
// no hooks, no classes. CardImage is the landscape twin of the share card (Poster.tsx), from a
// signed snapshot; NameImage writes a name on the glass-100 backdrop when there's no snapshot.

import type { CSSProperties, ReactNode } from "react";
import { PERSONAS } from "@/lib/persona";
import { GLYPHS } from "@/lib/pixels";
import type { ShareCard } from "@/lib/share";
import { fmt, hourLabel, plural } from "@/lib/story";

const MIST = "#f3fffb";
const MINT_SOFT = "#8ff7d6";
const MINT_PALE = "#c2fbe7";
const GRAD_WORD = "linear-gradient(100deg, #ffffff 10%, #b8ffe8 55%, #b9a8ff 100%)";
const DISPLAY = "Funnel Display";
const MONO = "Geist Mono";

const BACKGROUND = [
  "radial-gradient(circle at 98% 16%, rgba(30, 222, 168, 0.40) 0%, rgba(30, 222, 168, 0) 42%)",
  "radial-gradient(circle at 2% 92%, rgba(122, 94, 255, 0.46) 0%, rgba(122, 94, 255, 0) 44%)",
  "radial-gradient(circle at 55% 118%, rgba(255, 166, 136, 0.14) 0%, rgba(255, 166, 136, 0) 40%)",
  "radial-gradient(circle at 50% 45%, #041310 0%, #02070a 72%)",
].join(", ");

const GLASS: CSSProperties = {
  backgroundImage: "linear-gradient(160deg, rgba(32, 52, 48, 0.78) 0%, rgba(14, 26, 26, 0.72) 45%, rgba(14, 18, 30, 0.78) 100%)",
  border: "1.5px solid rgba(255, 255, 255, 0.14)",
  boxShadow: "0 40px 90px -30px rgba(0, 0, 0, 0.75), inset 0 1.5px 0 rgba(255, 255, 255, 0.35)",
};

const LABEL: CSSProperties = {
  fontFamily: MONO,
  fontWeight: 500,
  fontSize: 14,
  letterSpacing: 2.2,
  color: "rgba(255, 255, 255, 0.5)",
};

/** Rough advance widths of Funnel Display, in em. Satori has no layout pass to measure with. */
function ems(text: string): number {
  let w = 0;
  for (const ch of text) {
    if (ch === " ") w += 0.27;
    else if (/[0-9]/.test(ch)) w += 0.58;
    else if (/[ijlt.,:;|!'/-]/.test(ch)) w += 0.36;
    else if (/[mwMW]/.test(ch)) w += 0.82;
    else if (/[A-Z]/.test(ch)) w += 0.68;
    else w += 0.56;
  }
  return w;
}

/** Font size that fits `text` in `width` px, from `max` down to `min`. Mono text is 0.6 em a character. */
function fit(text: string, width: number, max: number, min: number, mono = false): number {
  const em = mono ? [...text].length * 0.6 : ems(text);
  return Math.floor(Math.max(min, Math.min(max, width / Math.max(1, em))));
}

function Orb({ hue, size, style }: { hue: "mint" | "violet"; size: number; style: CSSProperties }) {
  const body =
    hue === "mint"
      ? "radial-gradient(circle at 42% 38%, #d2fff2 0%, #55eec2 26%, #12ad85 56%, #054733 92%)"
      : "radial-gradient(circle at 42% 38%, #ece6ff 0%, #a796ff 26%, #6247e0 56%, #1d1155 92%)";
  const glow = hue === "mint" ? "rgba(40, 230, 175, 0.5)" : "rgba(130, 100, 255, 0.5)";
  return (
    <div
      style={{
        position: "absolute",
        width: size,
        height: size,
        borderRadius: size,
        backgroundImage: `radial-gradient(circle at 33% 27%, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0) 12%), ${body}`,
        boxShadow: `0 ${size * 0.16}px ${size * 0.4}px -${size * 0.06}px ${glow}`,
        ...style,
      }}
    />
  );
}

/** The Day 100 mark: a mint glass tile with nine day keys, the last one lit. */
function LogoMark({ size }: { size: number }) {
  const s = size / 32;
  const keys = [4.5, 13, 21.5];
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width: size,
        height: size,
        borderRadius: 8.5 * s,
        backgroundImage: "radial-gradient(circle at 30% 20%, #d6fff3 0%, #6cf2c9 40%, #19b88e 78%, #0b8a67 100%)",
        boxShadow: `0 ${4 * s}px ${12 * s}px rgba(60, 230, 180, 0.35), inset 0 ${0.6 * s}px 0 rgba(255, 255, 255, 0.7)`,
      }}
    >
      {keys.flatMap((y, r) =>
        keys.map((x, c) => {
          const n = r * 3 + c;
          const lit = n === 8;
          return (
            <div
              key={n}
              style={{
                position: "absolute",
                left: x * s,
                top: y * s,
                width: 6 * s,
                height: 6 * s,
                borderRadius: 1.9 * s,
                backgroundColor: lit ? "#ffffff" : `rgba(3, 38, 28, ${(0.5 + n * 0.055).toFixed(3)})`,
                boxShadow: lit ? `0 0 ${3 * s}px rgba(255, 255, 255, 0.95)` : "none",
              }}
            />
          );
        }),
      )}
    </div>
  );
}

function Wordmark({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <LogoMark size={size * 1.25} />
      <div style={{ display: "flex", marginLeft: size * 0.4, fontFamily: DISPLAY, fontSize: size, fontWeight: 500, letterSpacing: -size * 0.03 }}>
        <span>Day</span>
        <span style={{ marginLeft: size * 0.24, fontWeight: 600, color: MINT_SOFT }}>100</span>
      </div>
    </div>
  );
}

function Glyph({ rows, cell, gap }: { rows: readonly string[]; cell: number; gap: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {rows.map((row, r) => (
        <div key={r} style={{ display: "flex", marginTop: r ? gap : 0 }}>
          {[...row].map((ch, c) => (
            <div
              key={c}
              style={{
                width: cell,
                height: cell,
                marginLeft: c ? gap : 0,
                borderRadius: cell * 0.18,
                backgroundColor: ch === "#" ? "#ffffff" : "transparent",
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

const LEVEL_K = [0, 0.3, 0.62, 1];

function DayGrid({ grid, cell, gap }: { grid: number[]; cell: number; gap: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {Array.from({ length: 10 }, (_, r) => (
        <div key={r} style={{ display: "flex", marginTop: r ? gap : 0 }}>
          {Array.from({ length: 10 }, (_, c) => {
            const level = grid[r * 10 + c] ?? 0;
            const k = LEVEL_K[level];
            return (
              <div
                key={c}
                style={{
                  width: cell,
                  height: cell,
                  marginLeft: c ? gap : 0,
                  borderRadius: cell * 0.24,
                  backgroundColor: level ? `rgba(110, 246, 206, ${(0.35 + 0.65 * k).toFixed(3)})` : "rgba(255, 255, 255, 0.08)",
                  boxShadow: level ? `0 0 ${(3 + 7 * k).toFixed(1)}px rgba(80, 240, 190, 0.6)` : "none",
                }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function GradText({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <span style={{ backgroundImage: GRAD_WORD, backgroundClip: "text", color: "transparent", ...style }}>{children}</span>
  );
}

function cells(c: ShareCard): { label: string; value: string }[] {
  const first = c.firstDay === null ? "—" : c.firstDay < 0 ? "Pre-launch" : `Day ${c.firstDay}`;
  return [
    { label: "Transactions", value: fmt(c.tx) },
    { label: "First move", value: first },
    c.builder ? { label: "Packages", value: fmt(c.a) } : { label: "Realms used", value: fmt(c.a) },
    c.builder ? { label: "Lines of Gno", value: fmt(c.b) } : { label: "Active days", value: fmt(c.b) },
    c.top ? { label: "Top realm", value: c.top } : { label: "Streak", value: `${c.streak} ${plural(c.streak, "day")}` },
    { label: "Peak hour", value: c.peak === null ? "—" : hourLabel(c.peak) },
  ];
}

/** The landscape share card: persona, name, the 100-day grid and the six numbers. */
export function CardImage({ card, label }: { card: ShareCard; label: string }) {
  const persona = PERSONAS[card.persona];
  const newcomer = card.persona === "newcomer";
  const day = Math.min(Math.max(card.today, 0), 100);
  const row = cells(card);
  // Six cells share the card's 996 px; each but the first starts 22 px in.
  const cellWidth = 996 / row.length - 30;

  return (
    <div style={{ position: "relative", display: "flex", width: 1200, height: 630, backgroundColor: "#02070a", backgroundImage: BACKGROUND, color: MIST, fontFamily: DISPLAY }}>
      <Orb hue="violet" size={150} style={{ top: 10, right: 20 }} />

      <div
        style={{
          position: "absolute",
          left: 52,
          top: 44,
          width: 1096,
          height: 542,
          display: "flex",
          flexDirection: "column",
          borderRadius: 46,
          padding: "38px 50px 34px",
          ...GLASS,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Wordmark size={30} />
          <div style={{ ...LABEL, fontSize: 16, color: "rgba(255, 255, 255, 0.6)" }}>SEP 12 — DEC 21 · 2026</div>
        </div>

        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 108,
                  height: 108,
                  borderRadius: 32,
                  backgroundImage: "radial-gradient(circle at 30% 18%, #d6fff3 0%, #45e4b5 46%, #0b8a67 100%)",
                  boxShadow: "inset 0 1.5px 1px rgba(255, 255, 255, 0.95), 0 16px 34px -12px rgba(40, 220, 170, 0.7)",
                }}
              >
                <Glyph rows={GLYPHS[card.persona]} cell={9} gap={1.6} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 28 }}>
                <div style={{ ...LABEL, fontSize: 15, letterSpacing: 3, color: "rgba(255, 255, 255, 0.55)" }}>PERSONA</div>
                <div style={{ marginTop: 8, fontSize: 54, fontWeight: 500, letterSpacing: -1.9, lineHeight: 1 }}>{persona.name}</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", marginTop: 30 }}>
              <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: fit(label, 420, 28, 18, true), color: MIST }}>{label}</div>
              <div style={{ marginLeft: 14, fontSize: 21, color: "rgba(255, 255, 255, 0.55)" }}>first 100 days on gno.land</div>
            </div>
          </div>
          <DayGrid grid={card.grid} cell={17} gap={5.2} />
        </div>

        {newcomer ? (
          <div style={{ display: "flex", flexDirection: "column", borderTop: "1px solid rgba(255, 255, 255, 0.1)", paddingTop: 20 }}>
            <div style={LABEL}>CHAPTER ONE</div>
            <div style={{ display: "flex", alignItems: "baseline", marginTop: 8, fontSize: 50, lineHeight: 1, letterSpacing: -2.2 }}>
              <span style={{ fontWeight: 300 }}>{`Day ${day}.`}</span>
              <GradText style={{ marginLeft: 14, fontWeight: 600 }}>Story starts here.</GradText>
            </div>
            <div style={{ marginTop: 12, fontSize: 20, color: "rgba(255, 255, 255, 0.65)" }}>
              {card.tx === 0
                ? "No moves yet. The first one can be the Day 100 badge."
                : card.rank !== null
                  ? `Address #${fmt(card.rank)} on mainnet. The next move can be the Day 100 badge.`
                  : `${card.tx} ${plural(card.tx, "transaction")} so far. The next one can be the Day 100 badge.`}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", borderTop: "1px solid rgba(255, 255, 255, 0.1)" }}>
            {row.map((c, i) => (
              <div
                key={c.label}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  paddingTop: 20,
                  paddingLeft: i ? 22 : 0,
                  borderLeft: i ? "1px solid rgba(255, 255, 255, 0.1)" : "none",
                }}
              >
                <div style={{ ...LABEL, fontSize: 13 }}>{c.label.toUpperCase()}</div>
                <div style={{ display: "flex", alignItems: "flex-end", height: 46, marginTop: 8 }}>
                  <span style={{ fontSize: fit(c.value, cellWidth, 40, 20), lineHeight: 1, letterSpacing: -1 }}>{c.value}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Orb hue="mint" size={140} style={{ bottom: -46, left: -44 }} />
    </div>
  );
}

/** A name on the glass-100 backdrop: for story links shared without a snapshot. */
export function NameImage({ label, backdrop }: { label: string; backdrop: string }) {
  return (
    <div style={{ position: "relative", display: "flex", width: 1200, height: 630, backgroundColor: "#02070a", color: MIST, fontFamily: DISPLAY }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Satori draws plain <img> */}
      <img src={backdrop} width={1200} height={630} alt="" style={{ position: "absolute", left: 0, top: 0 }} />
      <div style={{ position: "absolute", left: 76, top: 172, width: 640, display: "flex", flexDirection: "column" }}>
        <div style={{ ...LABEL, fontSize: 15, letterSpacing: 2.7, color: MINT_PALE }}>SEP 12 — DEC 21 · GNO.LAND MAINNET</div>
        <div style={{ marginTop: 26, fontFamily: MONO, fontWeight: 500, fontSize: fit(label, 640, 62, 34, true), lineHeight: 1 }}>{label}</div>
        <div style={{ display: "flex", alignItems: "baseline", marginTop: 18, fontSize: 64, fontWeight: 300, letterSpacing: -3, lineHeight: 1 }}>
          <span>first</span>
          <GradText style={{ marginLeft: 16, fontWeight: 600 }}>100 days</GradText>
        </div>
        <div style={{ marginTop: 8, fontSize: 64, fontWeight: 300, letterSpacing: -3, lineHeight: 1 }}>on gno.land.</div>
        <div style={{ marginTop: 26, fontSize: 24, color: "rgba(243, 255, 251, 0.7)" }}>Tap to see the story, the card and the badge.</div>
      </div>
    </div>
  );
}
