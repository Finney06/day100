// Keeps finished cards for a few minutes, and shares one lookup between people who open
// the same card at the same time (a shared link, a judge and a builder).
import type { WrappedStats } from "../stats";
import { collectStats, type Progress } from "./collect";

const TTL_MS = 10 * 60_000;
const MAX_ENTRIES = 500;

const done = new Map<string, { stats: WrappedStats; at: number }>();
const running = new Map<string, Promise<WrappedStats>>();
const watchers = new Map<string, Set<(p: Progress) => void>>();
const lastProgress = new Map<string, Progress>();

/** A cached card, if a fresh one exists. */
export function cachedStats(address: string): WrappedStats | null {
  const hit = done.get(address);
  if (!hit) return null;
  if (Date.now() - hit.at > TTL_MS) {
    done.delete(address);
    return null;
  }
  return hit.stats;
}

/** Builds (or joins the build of) one address's card, reporting progress along the way. */
export function statsFor(address: string, onProgress?: (p: Progress) => void): Promise<WrappedStats> {
  const fresh = cachedStats(address);
  if (fresh) return Promise.resolve(fresh);

  if (onProgress) {
    let set = watchers.get(address);
    if (!set) watchers.set(address, (set = new Set()));
    set.add(onProgress);
    const last = lastProgress.get(address);
    if (last) onProgress(last);
  }

  let job = running.get(address);
  if (!job) {
    job = collectStats(address, (p) => {
      lastProgress.set(address, p);
      for (const watch of watchers.get(address) ?? []) watch(p);
    })
      .then((stats) => {
        if (done.size >= MAX_ENTRIES) done.delete(done.keys().next().value as string);
        done.set(address, { stats, at: Date.now() });
        return stats;
      })
      .finally(() => {
        running.delete(address);
        watchers.delete(address);
        lastProgress.delete(address);
      });
    running.set(address, job);
  }
  return job;
}
