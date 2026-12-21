import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

import { detectSource, estimateBytes } from "./catalog";
import { MediaItem } from "./types";

export type PermissionState = "granted" | "denied" | "blocked" | "undetermined";

/** The real gallery needs an Android/iOS build; web and Expo Go use sample media. */
export const canUseDeviceGallery =
  Platform.OS !== "web" && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

function lib() {
  // Lazy so the web preview never loads the native module.
  return require("expo-media-library/legacy") as typeof import("expo-media-library/legacy");
}

function toState(res: { granted: boolean; canAskAgain: boolean; status: string }): PermissionState {
  if (res.granted) return "granted";
  if (res.status === "undetermined") return "undetermined";
  return res.canAskAgain ? "denied" : "blocked";
}

export async function getGalleryPermission(): Promise<PermissionState> {
  if (!canUseDeviceGallery) return "granted";
  return toState(await lib().getPermissionsAsync(false, ["photo", "video"]));
}

export async function requestGalleryPermission(): Promise<PermissionState> {
  if (!canUseDeviceGallery) return "granted";
  return toState(await lib().requestPermissionsAsync(false, ["photo", "video"]));
}

const MAX_ITEMS = 6000;

export async function loadDeviceMedia(): Promise<MediaItem[]> {
  const ML = lib();
  const albums = await ML.getAlbumsAsync().catch(() => []);
  const albumNames = new Map(albums.map((a) => [a.id, a.title]));
  const out: MediaItem[] = [];
  let after: string | undefined;
  while (out.length < MAX_ITEMS) {
    const page = await ML.getAssetsAsync({
      first: 500,
      after,
      mediaType: [ML.MediaType.photo, ML.MediaType.video],
      sortBy: [[ML.SortBy.creationTime, false]],
    });
    for (const a of page.assets) {
      const isGif = a.filename.toLowerCase().endsWith(".gif");
      const kind = a.mediaType === "video" ? "video" : isGif ? "gif" : "photo";
      out.push({
        id: a.id,
        uri: a.uri,
        thumb: a.uri,
        kind,
        width: a.width,
        height: a.height,
        duration: a.duration,
        createdAt: a.creationTime,
        filename: a.filename,
        album: albumNames.get((a as { albumId?: string }).albumId ?? "") ?? "",
        source: detectSource(albumNames.get((a as { albumId?: string }).albumId ?? "") ?? "", a.filename),
        bytes: estimateBytes(kind, a.width, a.height, a.duration),
      });
    }
    if (!page.hasNextPage) break;
    after = page.endCursor;
  }
  return out;
}

/** Android shows one system confirmation for the whole list. */
export async function deleteFromDevice(ids: string[]): Promise<boolean> {
  if (!canUseDeviceGallery) return true;
  return lib().deleteAssetsAsync(ids);
}
