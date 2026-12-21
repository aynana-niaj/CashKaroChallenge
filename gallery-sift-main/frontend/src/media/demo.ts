import { estimateBytes } from "./catalog";
import { CategoryKey, MediaItem, MediaKind, SourceKey } from "./types";

// Sample media for the web preview and Expo Go, where the real gallery is not reachable.
const U = (id: string, w = 1080) => `https://images.unsplash.com/${id}?w=${w}&q=70&auto=format&fit=crop`;

type Seed = [id: string, source: SourceKey, tags: CategoryKey[]];

const PHOTOS: Seed[] = [
  ["photo-1554224155-6726b3ff858f", "downloads", ["bills"]],
  ["photo-1554224154-26032ffc0d07", "whatsapp", ["bills"]],
  ["photo-1556742049-0cfed4f6a45d", "camera", ["bills"]],
  ["photo-1586281380349-632531db7ed4", "downloads", ["documents"]],
  ["photo-1450101499163-c8848c66ca85", "camera", ["documents"]],
  ["photo-1580048915913-4f8f5cb481c4", "screenshots", ["documents"]],
  ["photo-1494790108377-be9c29b29330", "instagram", ["people"]],
  ["photo-1507003211169-0a1dd7228f2d", "whatsapp", ["people"]],
  ["photo-1529156069898-49953e39b3ac", "camera", ["people"]],
  ["photo-1529626455594-4ff0802cfb7e", "instagram", ["people"]],
  ["photo-1506744038136-46273834b3fb", "camera", ["nature"]],
  ["photo-1501785888041-af3ef285b470", "camera", ["nature"]],
  ["photo-1470071459604-3b5ec3a7fe05", "pins", ["nature"]],
  ["photo-1441974231531-c6227db76b6e", "camera", ["nature"]],
  ["photo-1500530855697-b586d89ba3ee", "pins", ["nature"]],
  ["photo-1519681393784-d120267933ba", "camera", ["nature"]],
  ["photo-1472214103451-9374bd1c798e", "whatsapp", ["nature"]],
  ["photo-1543466835-00a7907e9de1", "camera", ["pets"]],
  ["photo-1514888286974-6c03e2ca1dba", "camera", ["pets"]],
  ["photo-1517849845537-4d257902454a", "whatsapp", ["pets"]],
  ["photo-1504674900247-0877df9cc836", "instagram", ["food"]],
  ["photo-1565299624946-b28f40a0ae38", "camera", ["food"]],
  ["photo-1517248135467-4c7edcad34c4", "pins", ["food"]],
  ["photo-1512941937669-90a1b58e7e9c", "screenshots", []],
];

const VIDEOS: [uri: string, thumb: string, duration: number, source: SourceKey][] = [
  [
    "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    U("photo-1470071459604-3b5ec3a7fe05", 600),
    6,
    "camera",
  ],
  [
    "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4",
    U("photo-1441974231531-c6227db76b6e", 600),
    10,
    "whatsapp",
  ],
  ["https://media.w3.org/2010/05/sintel/trailer.mp4", U("photo-1519681393784-d120267933ba", 600), 52, "downloads"],
];

const GIF = "https://upload.wikimedia.org/wikipedia/commons/2/2c/Rotating_earth_%28large%29.gif";

export function demoMedia(): MediaItem[] {
  const day = 86_400_000;
  const base = Date.now();
  const make = (
    i: number,
    kind: MediaKind,
    uri: string,
    thumb: string,
    source: SourceKey,
    tags: CategoryKey[],
    duration = 0,
  ): MediaItem => ({
    id: `demo-${i}`,
    uri,
    thumb,
    kind,
    width: 1080,
    height: 1440,
    duration,
    createdAt: base - i * day * 9,
    filename: `${kind === "video" ? "VID" : "IMG"}_${20240000 + i}.${kind === "video" ? "mp4" : kind === "gif" ? "gif" : "jpg"}`,
    source,
    album: "",
    bytes: estimateBytes(kind, 3000, 4000, duration),
    presetTags: kind === "video" ? [...tags, "videos"] : tags,
  });

  const items = PHOTOS.map(([id, source, tags], i) => make(i, "photo", U(id), U(id, 400), source, tags));
  VIDEOS.forEach(([uri, thumb, d, source], i) => items.push(make(100 + i, "video", uri, thumb, source, [], d)));
  items.push(make(200, "gif", GIF, GIF, "downloads", []));

  // Two bursts of near-identical shots, a few seconds apart, to show similar-photo groups.
  const burst = (start: number, id: string, source: SourceKey, tags: CategoryKey[], frames: [number, number, number][]) =>
    frames.forEach(([x, y, z], k) => {
      const crop = `&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${z}`;
      const it = make(start + k, "photo", U(id) + crop, U(id, 400) + crop, source, tags);
      it.createdAt = base - 3 * day + start * 60_000 + k * 4000;
      // Later frames in a burst are a little smaller so shortlist quality ranking has a signal.
      it.width = 1080 - k * 48;
      it.height = 1440 - k * 64;
      it.bytes = estimateBytes("photo", it.width * 2, it.height * 2, 0);
      items.push(it);
    });
  burst(300, "photo-1506744038136-46273834b3fb", "camera", ["nature"], [
    [0.5, 0.5, 1],
    [0.45, 0.5, 1.1],
    [0.55, 0.45, 1.15],
    [0.4, 0.55, 1.2],
    [0.6, 0.5, 1.25],
  ]);
  burst(400, "photo-1543466835-00a7907e9de1", "camera", ["pets"], [
    [0.5, 0.5, 1],
    [0.45, 0.45, 1.1],
    [0.55, 0.5, 1.2],
  ]);
  return items;
}
