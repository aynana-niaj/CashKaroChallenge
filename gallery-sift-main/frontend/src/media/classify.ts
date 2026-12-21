import { NativeModules } from "react-native";

import { canUseDeviceGallery } from "./device";
import { CategoryKey, MediaItem } from "./types";

// On-device sorting with Google ML Kit (text + image labels). Nothing leaves the phone.
// Only available in an Android/iOS build; web and Expo Go fall back to simple rules.

type Labeler = { label: (uri: string) => Promise<{ text: string; confidence: number }[]> };
type Reader = { recognize: (uri: string) => Promise<{ text: string }> };

export const onDeviceSortingAvailable =
  canUseDeviceGallery && !!NativeModules.ImageLabeling && !!NativeModules.TextRecognition;

let labeler: Labeler | null = null;
let reader: Reader | null = null;
if (onDeviceSortingAvailable) {
  labeler = require("@react-native-ml-kit/image-labeling").default;
  reader = require("@react-native-ml-kit/text-recognition").default;
}

const BILL = /\b(total|subtotal|invoice|receipt|amount due|bill no|gst|vat|tax invoice|balance due|paid)\b|₹\s?\d|\$\s?\d|€\s?\d|£\s?\d/i;
const LABELS: [CategoryKey, RegExp][] = [
  ["people", /^(person|selfie|smile|crowd|team|beard|bride|baby|fun|event)$/i],
  ["pets", /^(dog|cat|bird|pet|horse|rabbit)$/i],
  ["food", /^(food|cuisine|dessert|cake|drink|fruit|vegetable|pizza|bread|coffee|meal)$/i],
  ["nature", /^(sky|plant|flower|tree|sunset|beach|mountain|lake|cloud|garden|forest|waterfall|river|sea)$/i],
];

export function ruleTags(item: MediaItem): CategoryKey[] {
  if (item.presetTags) return item.presetTags;
  const tags: CategoryKey[] = [];
  const name = item.filename.toLowerCase();
  if (item.kind === "video") tags.push("videos");
  if (/invoice|receipt|bill/.test(name)) tags.push("bills");
  else if (/scan|doc|pdf/.test(name)) tags.push("documents");
  return tags;
}

export async function classify(item: MediaItem): Promise<CategoryKey[]> {
  const tags = new Set(ruleTags(item));
  if (!labeler || !reader || item.kind !== "photo") return [...tags];
  try {
    const [{ text }, labels] = await Promise.all([reader.recognize(item.uri), labeler.label(item.uri)]);
    if (BILL.test(text)) tags.add("bills");
    else if (text.replace(/\s/g, "").length > 160 || labels.some((l) => /paper|document|text/i.test(l.text)))
      tags.add("documents");
    for (const [key, re] of LABELS) {
      if (labels.some((l) => l.confidence > 0.7 && re.test(l.text))) tags.add(key);
    }
  } catch {
    // Unreadable file: keep rule tags only.
  }
  return [...tags];
}
