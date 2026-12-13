// Reads the Day 100 Gno packages from ../gno, the same way `gnokey maketx addpkg` does:
// .gno, .toml and .md files plus a LICENSE, sorted by name. Only used by the local deploy page.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export interface PkgFile {
  name: string;
  body: string;
}

export interface LocalPackage {
  /** Package name, from its `package` clause. */
  name: string;
  /** Path it is published at, from gnomod.toml. */
  path: string;
  files: PkgFile[];
}

const GNO_DIR = path.resolve(process.cwd(), "../gno");
/** Publish order: each one imports the one before it (day100 uses milestone, the tavern uses day100). */
const ORDER = ["p/milestone", "r/day100", "r/tavern"];

function allowed(name: string): boolean {
  if (name.startsWith(".")) return false;
  return /\.(gno|toml|md)$/i.test(name) || /^licen[cs]e(\.txt)?$/i.test(name);
}

async function readPackage(rel: string): Promise<LocalPackage> {
  const dir = path.join(GNO_DIR, rel);
  const entries = await readdir(dir, { withFileTypes: true });
  const names = entries
    .filter((e) => e.isFile() && allowed(e.name))
    .map((e) => e.name)
    .sort();
  const files = await Promise.all(
    names.map(async (name) => ({ name, body: (await readFile(path.join(dir, name), "utf8")).replaceAll("\r\n", "\n") })),
  );
  const pkgPath = files.find((f) => f.name === "gnomod.toml")?.body.match(/^module\s*=\s*"([^"]+)"/m)?.[1];
  const source = files.find((f) => f.name.endsWith(".gno") && !f.name.endsWith("_test.gno"));
  const pkgName = source?.body.match(/^package\s+(\w+)/m)?.[1];
  if (!pkgPath || !pkgName) throw new Error(`${rel}: missing gnomod.toml module or package clause`);
  return { name: pkgName, path: pkgPath, files };
}

export function readPackages(): Promise<LocalPackage[]> {
  return Promise.all(ORDER.map(readPackage));
}
