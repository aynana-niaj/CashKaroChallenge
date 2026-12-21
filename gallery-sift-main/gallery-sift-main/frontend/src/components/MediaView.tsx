import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { StyleSheet } from "react-native";

import { MediaItem } from "@/src/media/types";

/** Full media render: contained image, or a video with native controls. */
export function MediaView({ item, autoPlay = true }: { item: MediaItem; autoPlay?: boolean }) {
  if (item.kind === "video") return <VideoMedia uri={item.uri} autoPlay={autoPlay} />;
  return <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} contentFit="contain" transition={150} />;
}

function VideoMedia({ uri, autoPlay }: { uri: string; autoPlay: boolean }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    if (autoPlay) p.play();
  });
  return <VideoView testID="media-video" player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls />;
}
