import { MediaItem } from "./types";

// Similar-photo groups without AI: shots taken in a quick burst (within 90s of each other),
// from the same album and with the same shape are almost always near-duplicates.
const GAP_MS = 90_000;

export interface SimilarGroups {
  groupOf: Map<string, string>;
  members: Map<string, string[]>;
}

export function findSimilar(items: MediaItem[]): SimilarGroups {
  const photos = items.filter((i) => i.kind === "photo").sort((a, b) => a.createdAt - b.createdAt);
  const groupOf = new Map<string, string>();
  const members = new Map<string, string[]>();
  let run: MediaItem[] = [];

  const flush = () => {
    if (run.length >= 2) {
      const gid = `g-${run[0].id}`;
      members.set(gid, run.map((i) => i.id));
      run.forEach((i) => groupOf.set(i.id, gid));
    }
    run = [];
  };

  for (const p of photos) {
    const last = run[run.length - 1];
    const sameShape = last && Math.abs(p.width / p.height - last.width / last.height) < 0.05;
    if (last && p.createdAt - last.createdAt <= GAP_MS && p.source === last.source && sameShape) run.push(p);
    else {
      flush();
      run = [p];
    }
  }
  flush();
  return { groupOf, members };
}
