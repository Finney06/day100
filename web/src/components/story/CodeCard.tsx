"use client";

import { motion, useReducedMotion } from "motion/react";
import { shortPath } from "@/lib/gnoland";

const KEYWORDS = new Set([
  "func", "return", "if", "else", "for", "range", "package", "import", "var", "const", "type",
  "struct", "map", "switch", "case", "default", "break", "continue", "defer", "go", "nil",
  "true", "false", "interface", "chan", "select", "goto", "fallthrough",
]);
const TYPES = new Set(["string", "int", "int64", "uint64", "bool", "error", "byte", "rune", "address", "realm", "any"]);

type Kind = "kw" | "type" | "str" | "com" | "num" | "fn" | "plain";

const TOKEN = /(\/\/.*$)|("(?:[^"\\]|\\.)*"|`[^`]*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)|(\s+|.)/g;

/** A tiny Go/Gno highlighter: enough for ten lines on a card, no dependency. */
function tokenize(line: string): { text: string; kind: Kind }[] {
  const out: { text: string; kind: Kind }[] = [];
  for (const m of line.matchAll(TOKEN)) {
    const [text, com, str, num, fn, word] = m;
    let kind: Kind = "plain";
    if (com) kind = "com";
    else if (str) kind = "str";
    else if (num) kind = "num";
    else if (fn) kind = KEYWORDS.has(fn) ? "kw" : TYPES.has(fn) ? "type" : "fn";
    else if (word) kind = KEYWORDS.has(word) ? "kw" : TYPES.has(word) ? "type" : "plain";
    out.push({ text, kind });
  }
  return out;
}

const COLORS: Record<Kind, string> = {
  kw: "text-mint-soft",
  type: "text-sky",
  str: "text-peach",
  com: "text-white/35",
  num: "text-violet-soft",
  fn: "text-white",
  plain: "text-white/75",
};

export function CodeCard({
  sample,
  delay = 1,
}: {
  sample: { path: string; file: string; startLine: number; lines: string[] };
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <figure className="glass overflow-hidden rounded-[calc(var(--u)*6)]">
      <figcaption className="t-meta flex items-center justify-between gap-3 border-b border-white/10 px-4.5 py-3 text-white/55">
        <span className="flex items-center gap-2">
          <span className="flex gap-1.5" aria-hidden>
            <span className="size-2 rounded-full bg-white/25" />
            <span className="size-2 rounded-full bg-white/25" />
            <span className="size-2 rounded-full bg-white/25" />
          </span>
          {sample.file}
        </span>
        <span className="truncate">{shortPath(sample.path)}</span>
      </figcaption>
      <pre className="t-meta overflow-hidden px-4.5 py-4 leading-[1.7]">
        <code>
          {sample.lines.map((line, i) => (
            <motion.span
              key={i}
              className="flex gap-4 whitespace-pre"
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: delay + i * 0.07, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="min-w-[2ch] shrink-0 text-right text-white/25 tabular-nums">{sample.startLine + i}</span>
              <span>
                {tokenize(line.replaceAll("\t", "  ")).map((t, j) => (
                  <span key={j} className={COLORS[t.kind]}>
                    {t.text}
                  </span>
                ))}
              </span>
            </motion.span>
          ))}
        </code>
      </pre>
    </figure>
  );
}
