import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { storage } from "@/src/utils/storage";

import { classify, onDeviceSortingAvailable, ruleTags } from "../media/classify";
import { demoMedia } from "../media/demo";
import {
  canUseDeviceGallery,
  deleteFromDevice,
  getGalleryPermission,
  loadDeviceMedia,
  PermissionState,
  requestGalleryPermission,
} from "../media/device";
import { findSimilar } from "../media/similar";
import { CategoryKey, Decision, MediaItem } from "../media/types";

export type BatchSize = 5 | 10 | 20;
export type Choice = "keep" | "delete" | "later";

export interface Profile {
  name: string;
  batchSize: BatchSize;
  onboarded: boolean;
  /** Remembered "For later" choice, in days. */
  laterDays: number | null;
  /** User agreed that Search web sends the photo to Google. */
  lensConsent: boolean;
}

interface Batch {
  id: string;
  date: string;
  ids: string[];
  done: string[];
  daily: boolean;
  /** Free sorting after the daily goal: the queue tops itself up, no fixed size. */
  flow?: boolean;
  /** Limit picks to these ids (a collection or album). */
  pool?: string[];
  label?: string;
}

interface Streak {
  count: number;
  best: number;
  lastDate: string | null;
  days: string[];
}

interface Stats {
  kept: number;
  later: number;
  deleted: number;
  freed: number;
}

interface Persisted {
  profile: Profile;
  decisions: Record<string, Decision>;
  tags: Record<string, CategoryKey[]>;
  batch: Batch | null;
  streak: Streak;
  stats: Stats;
  /** Items kept or deleted beyond the daily goal, today. */
  extra: { date: string; count: number };
}

const KEY = "sift_state_v1";
const DAY = 86_400_000;

const initial: Persisted = {
  profile: { name: "", batchSize: 10, onboarded: false, laterDays: null, lensConsent: false },
  decisions: {},
  tags: {},
  batch: null,
  streak: { count: 0, best: 0, lastDate: null, days: [] },
  stats: { kept: 0, later: 0, deleted: 0, freed: 0 },
  extra: { date: "", count: 0 },
};

const QUEUE = 3;
export const CHECKPOINT = 50;

export function dayKey(t = Date.now()): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function isReviewed(d: Decision | undefined, now = Date.now()) {
  if (!d) return false;
  return !(d.status === "later" && d.until <= now);
}

interface SiftContext extends Persisted {
  ready: boolean;
  loading: boolean;
  demo: boolean;
  permission: PermissionState;
  items: MediaItem[];
  byId: Map<string, MediaItem>;
  sorting: { done: number; total: number } | null;
  currentStreak: number;
  tagsFor: (item: MediaItem) => CategoryKey[];
  requestAccess: () => Promise<PermissionState>;
  reload: () => Promise<void>;
  updateProfile: (p: Partial<Profile>) => void;
  ensureTodayBatch: () => void;
  /** Continue today's pile (optionally from a collection) or, once done, sort freely. */
  startSorting: (poolIds?: string[], label?: string) => boolean;
  extraToday: number;
  decide: (id: string, choice: Choice, laterDays?: number) => DecideResult;
  /** Decide several items at once; `slotId` is the pile slot they fill (similar-photo groups). */
  decideMany: (slotId: string | null, choices: Record<string, Choice>, laterDays?: number) => DecideResult;
  groupOf: Map<string, string>;
  groupMembers: Map<string, string[]>;
  undo: () => string | null;
  canUndo: boolean;
  restore: (ids: string[]) => void;
  revert: (id: string, prev?: Decision) => void;
  emptyBin: (ids: string[]) => Promise<boolean>;
  viewerIds: string[];
  setViewerIds: (ids: string[]) => void;
}

type DecideResult = { finishedBatch: boolean; checkpoint: number | null };

interface UndoEntry {
  prevDecisions: Record<string, Decision | undefined>;
  prevBatch: Batch | null;
  prevStreak: Streak;
  prevExtra: Persisted["extra"];
  prevStats: Stats;
}

const Ctx = createContext<SiftContext | null>(null);

export function SiftProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(initial);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [permission, setPermission] = useState<PermissionState>("undetermined");
  const [items, setItems] = useState<MediaItem[]>([]);
  const [sorting, setSorting] = useState<{ done: number; total: number } | null>(null);
  const [viewerIds, setViewerIds] = useState<string[]>([]);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const itemsRef = useRef<MediaItem[]>([]);
  itemsRef.current = items;
  const stateRef = useRef(state);
  stateRef.current = state;

  // Load persisted state once.
  useEffect(() => {
    storage.getItem(KEY, null).then((raw) => {
      if (raw && typeof raw === "object") {
        const saved = raw as unknown as Persisted;
        setState({ ...initial, ...saved, profile: { ...initial.profile, ...saved.profile } });
      }
      setReady(true);
    });
  }, []);

  // Persist on change (debounced).
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => storage.setItem(KEY, state as unknown as string), 400);
    return () => clearTimeout(t);
  }, [state, ready]);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      if (!canUseDeviceGallery) {
        setPermission("granted");
        setItems(demoMedia());
        return;
      }
      const p = await getGalleryPermission();
      setPermission(p);
      setItems(p === "granted" ? await loadDeviceMedia() : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && state.profile.onboarded) reload();
    else if (ready) setLoading(false);
  }, [ready, state.profile.onboarded, reload]);

  // Re-check access when returning from system settings.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active" && stateRef.current.profile.onboarded && permission !== "granted") reload();
    });
    return () => sub.remove();
  }, [permission, reload]);

  const requestAccess = useCallback(async () => {
    const p = await requestGalleryPermission();
    setPermission(p);
    if (p === "granted" && stateRef.current.profile.onboarded) reload();
    return p;
  }, [reload]);

  // Background on-device sorting, a few photos at a time.
  useEffect(() => {
    if (!onDeviceSortingAvailable || items.length === 0) return;
    let cancelled = false;
    const pending = items.filter((i) => i.kind === "photo" && !stateRef.current.tags[i.id]);
    if (pending.length === 0) return;
    (async () => {
      let buffer: Record<string, CategoryKey[]> = {};
      for (let n = 0; n < pending.length && !cancelled; n++) {
        buffer[pending[n].id] = await classify(pending[n]);
        if (n % 20 === 19 || n === pending.length - 1) {
          const chunk = buffer;
          buffer = {};
          setState((s) => ({ ...s, tags: { ...s.tags, ...chunk } }));
          setSorting(n === pending.length - 1 ? null : { done: n + 1, total: pending.length });
          await new Promise((r) => setTimeout(r, 30));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [items]);

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const similar = useMemo(() => findSimilar(items), [items]);
  const groupOfRef = useRef(similar.groupOf);
  groupOfRef.current = similar.groupOf;

  const tagsFor = useCallback((item: MediaItem) => state.tags[item.id] ?? ruleTags(item), [state.tags]);

  const ensureTodayBatch = useCallback(() => {
    if (loading || items.length === 0) return;
    setState((s) => {
      if (s.batch && s.batch.date === dayKey()) return s;
      const ids = shuffle(candidates(s, undefined, new Set()))
        .slice(0, s.profile.batchSize)
        .map((i) => i.id);
      return { ...s, batch: { id: `${Date.now()}`, date: dayKey(), ids, done: [], daily: true } };
    });
  }, [loading, items.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const candidates = (s: Persisted, poolIds: string[] | undefined, exclude: Set<string>) => {
    const now = Date.now();
    const allowed = poolIds ? new Set(poolIds) : null;
    // One slot per similar-photo group: skip groups already represented in `exclude`.
    const seen = new Set<string>();
    exclude.forEach((id) => {
      const g = groupOfRef.current.get(id);
      if (g) seen.add(g);
    });
    return itemsRef.current.filter((i) => {
      if (exclude.has(i.id) || isReviewed(s.decisions[i.id], now) || (allowed && !allowed.has(i.id))) return false;
      const g = groupOfRef.current.get(i.id);
      if (!g) return true;
      if (seen.has(g)) return false;
      seen.add(g);
      return true;
    });
  };

  const startSorting = useCallback((poolIds?: string[], label?: string) => {
    const s = stateRef.current;
    const today = dayKey();
    const b = s.batch;
    let next: Batch;
    if (b && b.daily && b.date === today && b.done.length < b.ids.length) {
      const need = b.ids.length - b.done.length;
      const exclude = new Set(b.done);
      let fresh = shuffle(candidates(s, poolIds, exclude)).slice(0, need).map((i) => i.id);
      if (fresh.length === 0) return false;
      if (fresh.length < need) {
        // Small collection: top the daily goal up from the whole gallery.
        fresh.forEach((id) => exclude.add(id));
        fresh = [...fresh, ...shuffle(candidates(s, undefined, exclude)).slice(0, need - fresh.length).map((i) => i.id)];
      }
      next = { ...b, ids: [...b.done, ...fresh], pool: poolIds, label };
    } else {
      const fresh = shuffle(candidates(s, poolIds, new Set())).slice(0, QUEUE).map((i) => i.id);
      if (fresh.length === 0) return false;
      next = { id: `${Date.now()}`, date: today, ids: fresh, done: [], daily: false, flow: true, pool: poolIds, label };
    }
    const updated = { ...s, batch: next };
    stateRef.current = updated;
    setState(updated);
    setUndoStack([]);
    return true;
  }, []);

  const decideMany = useCallback(
    (slotId: string | null, choices: Record<string, Choice>, laterDays?: number): DecideResult => {
      const s = stateRef.current;
      const now = Date.now();
      const make = (c: Choice): Decision =>
        c === "keep"
          ? { status: "kept", at: now }
          : c === "delete"
            ? { status: "binned", at: now }
            : { status: "later", at: now, until: now + (laterDays ?? 7) * DAY };

      const decisions = { ...s.decisions };
      const stats = { ...s.stats };
      const prevDecisions: Record<string, Decision | undefined> = {};
      for (const [id, c] of Object.entries(choices)) {
        const prev = s.decisions[id];
        prevDecisions[id] = prev;
        if (prev?.status === "kept") stats.kept--;
        if (prev?.status === "later") stats.later--;
        if (c === "keep") stats.kept++;
        if (c === "later") stats.later++;
        decisions[id] = make(c);
      }
      const after = { ...s, decisions };

      let batch = s.batch;
      let streak = s.streak;
      let finishedBatch = false;
      let extra = s.extra;
      let checkpoint: number | null = null;
      const inBatch = !!slotId && !!batch && batch.ids.includes(slotId) && !batch.done.includes(slotId);
      if (batch && inBatch && slotId) {
        const consumed = Object.values(choices).some((c) => c !== "later");
        if (!consumed) {
          // Later doesn't use up the pile: swap in another unreviewed item, or drop the slot.
          let pool = candidates(after, batch.pool, new Set(batch.ids));
          // Daily goal stays fixed: fall back to the whole gallery when the collection is used up.
          if (!pool.length && batch.daily && batch.pool) pool = candidates(after, undefined, new Set(batch.ids));
          const sub = pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null;
          batch = {
            ...batch,
            ids: sub ? batch.ids.map((x) => (x === slotId ? sub : x)) : batch.ids.filter((x) => x !== slotId),
          };
        } else {
          batch = { ...batch, done: [...batch.done, slotId] };
          if (batch.flow) {
            extra = { date: dayKey(), count: (extra.date === dayKey() ? extra.count : 0) + 1 };
            if (extra.count % CHECKPOINT === 0) checkpoint = extra.count;
          }
        }
        if (batch.flow) {
          const queued = batch.ids.filter((x) => !batch!.done.includes(x)).length;
          if (queued < QUEUE) {
            const more = shuffle(candidates(after, batch.pool, new Set(batch.ids)))
              .slice(0, QUEUE - queued)
              .map((i) => i.id);
            batch = { ...batch, ids: [...batch.ids, ...more] };
          }
        }
        finishedBatch = batch.ids.length > 0 && batch.done.length >= batch.ids.length;
        const today = dayKey();
        if (finishedBatch && batch.daily && streak.lastDate !== today) {
          const continued = streak.lastDate === dayKey(now - DAY);
          const count = continued ? streak.count + 1 : 1;
          streak = {
            count,
            best: Math.max(streak.best, count),
            lastDate: today,
            days: [...streak.days.slice(-59), today],
          };
        }
      }

      const next: Persisted = { ...s, batch, streak, stats, extra, decisions };
      stateRef.current = next;
      setState(next);
      if (inBatch)
        setUndoStack((u) => [
          ...u.slice(-19),
          { prevDecisions, prevBatch: s.batch, prevStreak: s.streak, prevExtra: s.extra, prevStats: s.stats },
        ]);
      return { finishedBatch, checkpoint };
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const decide = useCallback(
    (id: string, choice: Choice, laterDays?: number) => decideMany(id, { [id]: choice }, laterDays),
    [decideMany],
  );

  const undo = useCallback(() => {
    const last = undoStack[undoStack.length - 1];
    if (!last) return null;
    setUndoStack((u) => u.slice(0, -1));
    setState((s) => {
      const decisions = { ...s.decisions };
      for (const [id, prev] of Object.entries(last.prevDecisions)) {
        if (prev) decisions[id] = prev;
        else delete decisions[id];
      }
      const batch = s.batch && last.prevBatch && s.batch.id === last.prevBatch.id ? last.prevBatch : s.batch;
      return { ...s, decisions, stats: last.prevStats, batch, streak: last.prevStreak, extra: last.prevExtra };
    });
    return Object.keys(last.prevDecisions)[0] ?? null;
  }, [undoStack]);

  /** Put an item back to an earlier decision (undo outside a pile). */
  const revert = useCallback((id: string, prev?: Decision) => {
    setState((s) => {
      const decisions = { ...s.decisions };
      const stats = { ...s.stats };
      const cur = decisions[id];
      if (cur?.status === "kept") stats.kept--;
      if (cur?.status === "later") stats.later--;
      if (prev?.status === "kept") stats.kept++;
      if (prev?.status === "later") stats.later++;
      if (prev) decisions[id] = prev;
      else delete decisions[id];
      return { ...s, decisions, stats };
    });
  }, []);

  const restore = useCallback((ids: string[]) => {
    const now = Date.now();
    setState((s) => {
      const decisions = { ...s.decisions };
      ids.forEach((id) => (decisions[id] = { status: "kept", at: now }));
      return { ...s, decisions, stats: { ...s.stats, kept: s.stats.kept + ids.length } };
    });
  }, []);

  const emptyBin = useCallback(
    async (ids: string[]) => {
      const ok = await deleteFromDevice(ids).catch(() => false);
      if (!ok) return false;
      const now = Date.now();
      const freed = ids.reduce((sum, id) => sum + (byId.get(id)?.bytes ?? 0), 0);
      setState((s) => {
        const decisions = { ...s.decisions };
        ids.forEach((id) => (decisions[id] = { status: "deleted", at: now }));
        return {
          ...s,
          decisions,
          stats: { ...s.stats, deleted: s.stats.deleted + ids.length, freed: s.stats.freed + freed },
        };
      });
      if (canUseDeviceGallery) setItems((list) => list.filter((i) => !ids.includes(i.id)));
      return true;
    },
    [byId],
  );

  const updateProfile = useCallback((p: Partial<Profile>) => {
    setState((s) => ({ ...s, profile: { ...s.profile, ...p } }));
  }, []);

  const currentStreak =
    state.streak.lastDate === dayKey() || state.streak.lastDate === dayKey(Date.now() - DAY)
      ? state.streak.count
      : 0;

  // Hide items deleted for good (demo media cannot really be removed).
  const visibleItems = useMemo(
    () => items.filter((i) => state.decisions[i.id]?.status !== "deleted"),
    [items, state.decisions],
  );

  const value: SiftContext = {
    ...state,
    ready,
    loading,
    demo: !canUseDeviceGallery,
    permission,
    items: visibleItems,
    byId,
    sorting,
    currentStreak,
    tagsFor,
    requestAccess,
    reload,
    updateProfile,
    ensureTodayBatch,
    startSorting,
    extraToday: state.extra.date === dayKey() ? state.extra.count : 0,
    decide,
    decideMany,
    groupOf: similar.groupOf,
    groupMembers: similar.members,
    undo,
    canUndo: undoStack.length > 0,
    restore,
    revert,
    emptyBin,
    viewerIds,
    setViewerIds,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSift() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSift must be used inside SiftProvider");
  return ctx;
}
