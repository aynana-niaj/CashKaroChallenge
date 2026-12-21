import { useMemo } from "react";

import { CATEGORIES, SOURCES } from "../media/catalog";
import { MediaItem, ReviewFilter } from "../media/types";

import { isReviewed, useSift } from "./sift";

export interface Group {
  key: string;
  label: string;
  items: MediaItem[];
}

export function useMatchesFilter() {
  const { decisions } = useSift();
  return useMemo(() => {
    const now = Date.now();
    return (item: MediaItem, filter: ReviewFilter) => {
      const d = decisions[item.id];
      if (d?.status === "binned") return false;
      if (filter === "all") return true;
      const reviewed = isReviewed(d, now);
      return filter === "reviewed" ? reviewed : !reviewed;
    };
  }, [decisions]);
}

/** Collections by use case (on-device sorting) and albums by source. */
export function useGroups(filter: ReviewFilter = "all") {
  const { items, tagsFor } = useSift();
  const matches = useMatchesFilter();
  return useMemo(() => {
    const visible = items.filter((i) => matches(i, filter));
    const categories: Group[] = CATEGORIES.map((c) => ({
      key: `tag-${c.key}`,
      label: c.label,
      items: visible.filter((i) => tagsFor(i).includes(c.key)),
    })).filter((g) => g.items.length > 0);
    const sources: Group[] = SOURCES.map((s) => ({
      key: `source-${s.key}`,
      label: s.label,
      items: visible.filter((i) => i.source === s.key),
    })).filter((g) => g.items.length > 0);
    return { categories, sources };
  }, [items, tagsFor, matches, filter]);
}

export function useBinned() {
  const { items, decisions } = useSift();
  return useMemo(() => items.filter((i) => decisions[i.id]?.status === "binned"), [items, decisions]);
}

export function useSnoozed() {
  const { items, decisions } = useSift();
  return useMemo(() => {
    const now = Date.now();
    return items.filter((i) => {
      const d = decisions[i.id];
      return d?.status === "later" && d.until > now;
    });
  }, [items, decisions]);
}

/**
 * Progress of the current pile. The daily pile has a fixed size; free sorting after the
 * daily goal is shown as piles of the user's size ("Pile 2") without stopping.
 */
export function usePileProgress() {
  const { batch, byId, profile, extraToday } = useSift();
  return useMemo(() => {
    const pile = (batch?.ids ?? []).filter((id) => byId.has(id));
    const remaining = pile.filter((id) => !batch?.done.includes(id));
    if (batch?.flow) {
      const size = profile.batchSize;
      return {
        flow: true,
        pile,
        remaining,
        done: extraToday % size,
        total: size,
        pileNo: 2 + Math.floor(extraToday / size),
        finished: remaining.length === 0,
      };
    }
    const done = pile.length - remaining.length;
    return { flow: false, pile, remaining, done, total: pile.length, pileNo: 1, finished: pile.length > 0 && remaining.length === 0 };
  }, [batch, byId, profile.batchSize, extraToday]);
}
