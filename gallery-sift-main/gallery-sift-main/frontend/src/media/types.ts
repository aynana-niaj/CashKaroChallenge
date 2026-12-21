export type MediaKind = "photo" | "video" | "gif";

export type SourceKey = "camera" | "screenshots" | "downloads" | "whatsapp" | "instagram" | "pins" | "other";

export type CategoryKey = "bills" | "documents" | "people" | "nature" | "pets" | "food" | "videos";

export interface MediaItem {
  id: string;
  uri: string;
  thumb: string;
  kind: MediaKind;
  width: number;
  height: number;
  duration: number;
  createdAt: number;
  filename: string;
  source: SourceKey;
  /** Album or folder name as the phone reports it. */
  album: string;
  bytes: number;
  /** Only demo items carry preset categories. */
  presetTags?: CategoryKey[];
}

export type Decision =
  | { status: "kept"; at: number }
  | { status: "later"; at: number; until: number }
  | { status: "binned"; at: number }
  | { status: "deleted"; at: number };

export type ReviewFilter = "all" | "todo" | "reviewed";
