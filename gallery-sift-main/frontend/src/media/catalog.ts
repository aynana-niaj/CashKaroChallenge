import { CategoryKey, SourceKey } from "./types";

export const SOURCES: { key: SourceKey; label: string }[] = [
  { key: "camera", label: "Camera" },
  { key: "screenshots", label: "Screenshots" },
  { key: "downloads", label: "Downloads" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "instagram", label: "Instagram" },
  { key: "pins", label: "Pins" },
  { key: "other", label: "Other" },
];

export const CATEGORIES: { key: CategoryKey; label: string }[] = [
  { key: "bills", label: "Bills" },
  { key: "documents", label: "Documents" },
  { key: "people", label: "People" },
  { key: "nature", label: "Nature" },
  { key: "pets", label: "Pets" },
  { key: "food", label: "Food" },
  { key: "videos", label: "Videos" },
];

export function labelFor(key: string): string {
  return (
    SOURCES.find((s) => s.key === key)?.label ?? CATEGORIES.find((c) => c.key === key)?.label ?? key
  );
}

export function detectSource(album: string, filename: string): SourceKey {
  const hay = `${album} ${filename}`.toLowerCase();
  if (/screenshot|screen_shot|screen recording/.test(hay)) return "screenshots";
  if (/whatsapp|-wa\d{4}/.test(hay)) return "whatsapp";
  if (/instagram/.test(hay)) return "instagram";
  if (/pinterest|\bpins\b/.test(hay)) return "pins";
  if (/download/.test(hay)) return "downloads";
  if (/camera|dcim|^img_|^vid_|^pxl_/.test(album.toLowerCase()) || /^(img|vid|pxl)_/.test(filename.toLowerCase()))
    return "camera";
  return "other";
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  if (bytes >= 1e6) return `${Math.round(bytes / 1e6)} MB`;
  if (bytes > 0) return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
  return "0 MB";
}

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Rough size estimate; MediaStore sizes are not exposed by the media library. */
export function estimateBytes(kind: string, width: number, height: number, duration: number): number {
  if (kind === "video") return Math.max(1, duration) * 1_500_000;
  if (kind === "gif") return 2_000_000;
  return Math.max(400_000, width * height * 0.3);
}
