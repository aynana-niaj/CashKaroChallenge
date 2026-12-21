import { MediaItem } from "./types";

export type KeepRange = "1-2" | "3-4" | "5-6";

export interface ShortlistCriteria {
  bestQuality: boolean;
  removeRepeats: boolean;
}

export const KEEP_RANGES: { value: KeepRange; label: string; count: number }[] = [
  { value: "1-2", label: "1-2", count: 2 },
  { value: "3-4", label: "3-4", count: 4 },
  { value: "5-6", label: "5-6", count: 6 },
];

const REPEAT_GAP_MS = 8_000;

/** Larger, heavier files usually hold more detail, so they rank as better quality. */
export function qualityScore(item: MediaItem): number {
  const pixels = Math.max(1, item.width * item.height);
  const bytes = Math.max(1, item.bytes);
  return pixels * 0.6 + bytes * 0.4;
}

function clusterRepeats(items: MediaItem[]): MediaItem[][] {
  const sorted = [...items].sort((a, b) => a.createdAt - b.createdAt);
  const clusters: MediaItem[][] = [];
  for (const item of sorted) {
    const last = clusters[clusters.length - 1];
    const prev = last?.[last.length - 1];
    const closeInTime = !!prev && item.createdAt - prev.createdAt <= REPEAT_GAP_MS;
    const sameShape = !!prev && Math.abs(item.width / item.height - prev.width / prev.height) < 0.08;
    if (last && closeInTime && sameShape) last.push(item);
    else clusters.push([item]);
  }
  return clusters;
}

function pickBest(items: MediaItem[], preferQuality: boolean): MediaItem {
  if (!preferQuality) return items[0];
  return [...items].sort((a, b) => qualityScore(b) - qualityScore(a) || a.createdAt - b.createdAt)[0];
}

/** Keep the chosen number of shots; mark the rest for delete. */
export function shortlistSimilar(
  items: MediaItem[],
  keepRange: KeepRange,
  criteria: ShortlistCriteria,
): { keep: string[]; remove: string[] } {
  if (items.length === 0) return { keep: [], remove: [] };
  const target = Math.min(KEEP_RANGES.find((r) => r.value === keepRange)?.count ?? 2, items.length);
  const ranked = [...items].sort((a, b) => qualityScore(b) - qualityScore(a) || a.createdAt - b.createdAt);

  let pool = ranked;
  if (criteria.removeRepeats) {
    pool = clusterRepeats(items).map((cluster) => pickBest(cluster, criteria.bestQuality));
    if (pool.length < target) {
      const picked = new Set(pool.map((i) => i.id));
      for (const item of ranked) {
        if (pool.length >= target) break;
        if (!picked.has(item.id)) {
          pool.push(item);
          picked.add(item.id);
        }
      }
    }
  }

  const ordered = criteria.bestQuality || !criteria.removeRepeats
    ? [...pool].sort((a, b) => qualityScore(b) - qualityScore(a) || a.createdAt - b.createdAt)
    : [...pool].sort((a, b) => a.createdAt - b.createdAt);
  const keepIds = new Set(ordered.slice(0, target).map((i) => i.id));
  return {
    keep: items.filter((i) => keepIds.has(i.id)).map((i) => i.id),
    remove: items.filter((i) => !keepIds.has(i.id)).map((i) => i.id),
  };
}
