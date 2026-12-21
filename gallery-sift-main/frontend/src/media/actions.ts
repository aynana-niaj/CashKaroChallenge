import { Linking, Platform } from "react-native";

import { SiftLensModule } from "@/modules/sift-lens";

import { labelFor } from "./catalog";
import { canUseDeviceGallery } from "./device";
import { MediaItem } from "./types";

const LENS_WEB = "https://lens.google.com/";

function lib() {
  return require("expo-media-library/legacy") as typeof import("expo-media-library/legacy");
}

/** Google Lens: the Google app on Android builds, Lens on the web otherwise. */
export async function searchWeb(item: MediaItem) {
  if (canUseDeviceGallery && Platform.OS === "android" && item.kind !== "video" && SiftLensModule) {
    try {
      const contentUri = await lib().getAssetContentUriAsync(item.id);
      if (SiftLensModule.searchImage(contentUri)) return;
    } catch {
      // Fall through to the website.
    }
  }
  const url = canUseDeviceGallery
    ? LENS_WEB
    : `${LENS_WEB}uploadbyurl?url=${encodeURIComponent(item.kind === "video" ? item.thumb : item.uri)}`;
  await Linking.openURL(url);
}

export const canOpenInGallery = canUseDeviceGallery && Platform.OS === "android";

export async function openInGallery(item: MediaItem) {
  const IntentLauncher = require("expo-intent-launcher") as typeof import("expo-intent-launcher");
  const contentUri = await lib().getAssetContentUriAsync(item.id);
  IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
    data: contentUri,
    type: item.kind === "video" ? "video/*" : "image/*",
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
  }).catch(() => {});
}

export interface MediaDetails {
  filename: string;
  date: string;
  album: string;
  size: string;
  dimensions: string;
  length?: string;
  type: string;
}

function bytesLabel(bytes: number) {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
}

export async function getDetails(item: MediaItem): Promise<MediaDetails> {
  let exact: number | null = null;
  if (canUseDeviceGallery) {
    try {
      const info = await lib().getAssetInfoAsync(item.id);
      if (info.localUri) {
        const { File } = require("expo-file-system") as typeof import("expo-file-system");
        exact = new File(info.localUri).size ?? null;
      }
    } catch {
      exact = null;
    }
  }
  const s = Math.round(item.duration);
  return {
    filename: item.filename,
    date: new Date(item.createdAt).toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
    album: item.album || labelFor(item.source),
    size: exact ? bytesLabel(exact) : `about ${bytesLabel(item.bytes)}`,
    dimensions: `${item.width} × ${item.height}`,
    length: item.kind === "video" ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : undefined,
    type: item.kind === "gif" ? "GIF" : item.kind === "video" ? "Video" : "Photo",
  };
}
