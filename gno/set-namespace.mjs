#!/usr/bin/env node
// Moves the Day 100 Gno code to another namespace before publishing, for example from the
// g1 address to a registered username:
//
//   node set-namespace.mjs nym-alice123
//
// It rewrites every gno.land/p/<old>/ and gno.land/r/<old>/ path (module lines, imports,
// tests, READMEs). The owner address inside the realm is a wallet, not a path, so it stays.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const next = (process.argv[2] ?? "").trim().replace(/^@/, "");
const NAME = /^nym-[a-z]{5,13}\d{3}$/;
const ADDRESS = /^g1[02-9ac-hj-np-z]{38}$/;
if (!NAME.test(next) && !ADDRESS.test(next)) {
  console.error("Give a username like nym-alice123 or a g1 address.");
  process.exit(1);
}

const mod = readFileSync(join(root, "p/milestone/gnomod.toml"), "utf8");
const current = mod.match(/module\s*=\s*"gno\.land\/p\/([^/]+)\/milestone"/)?.[1];
if (!current) {
  console.error("Couldn't read the current namespace from p/milestone/gnomod.toml.");
  process.exit(1);
}
if (current === next) {
  console.log(`Already using ${next}.`);
  process.exit(0);
}

const files = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(gno|toml|md)$/.test(name)) files.push(path);
  }
}
walk(join(root, "p"));
walk(join(root, "r"));

let changed = 0;
for (const file of files) {
  const before = readFileSync(file, "utf8");
  const after = before
    .replaceAll(`gno.land/p/${current}/`, `gno.land/p/${next}/`)
    .replaceAll(`gno.land/r/${current}/`, `gno.land/r/${next}/`);
  if (after !== before) {
    writeFileSync(file, after);
    changed++;
    console.log("updated", file.slice(root.length + 1));
  }
}
console.log(`${current} -> ${next}: ${changed} files. Run the tests again before publishing.`);
