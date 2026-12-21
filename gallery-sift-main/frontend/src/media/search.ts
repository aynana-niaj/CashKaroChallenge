import { CATEGORIES, SOURCES, labelFor } from "./catalog";
import { CategoryKey, MediaItem } from "./types";

const ALIASES: Record<string, CategoryKey> = {
  bill: "bills",
  bills: "bills",
  receipt: "bills",
  receipts: "bills",
  invoice: "bills",
  invoices: "bills",
  document: "documents",
  documents: "documents",
  doc: "documents",
  docs: "documents",
  scan: "documents",
  people: "people",
  person: "people",
  selfie: "people",
  nature: "nature",
  landscape: "nature",
  pet: "pets",
  pets: "pets",
  dog: "pets",
  cat: "pets",
  food: "food",
  meal: "food",
  video: "videos",
  videos: "videos",
};

function categoriesForWord(word: string): CategoryKey[] {
  const hits = new Set<CategoryKey>();
  const alias = ALIASES[word];
  if (alias) hits.add(alias);
  for (const c of CATEGORIES) {
    if (c.key.includes(word) || c.label.toLowerCase().includes(word) || word.includes(c.key)) hits.add(c.key);
  }
  return [...hits];
}

/** True when every keyword matches a detected tag, filename, album, source, or kind. */
export function matchesSearch(item: MediaItem, query: string, tags: CategoryKey[]): boolean {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const source = labelFor(item.source).toLowerCase();
  const hay = `${item.filename} ${item.album} ${item.source} ${source} ${item.kind} ${tags.join(" ")}`.toLowerCase();
  return words.every((word) => {
    if (categoriesForWord(word).some((key) => tags.includes(key))) return true;
    if (SOURCES.some((s) => (s.key.includes(word) || s.label.toLowerCase().includes(word)) && item.source === s.key)) return true;
    return hay.includes(word);
  });
}
