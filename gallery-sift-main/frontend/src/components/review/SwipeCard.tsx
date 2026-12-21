import { Image } from "expo-image";
import { Ref, useImperativeHandle } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { labelFor } from "@/src/media/catalog";
import { MediaItem } from "@/src/media/types";
import { colors, radius, space } from "@/src/theme";

import { AppText } from "../AppText";
import { PlayIcon, StackIcon } from "../icons";

export type SwipeDir = "left" | "right" | "up";
export type Intent = "keep" | "delete" | "later" | null;

export interface SwipeCardHandle {
  fling: (dir: SwipeDir) => void;
}

interface Props {
  item: MediaItem;
  groupCount?: number;
  x: SharedValue<number>;
  onSwiped: (dir: SwipeDir) => void;
  onIntent: (intent: Intent) => void;
  /** Swipe up released past the threshold; parent decides (remembered choice or sheet). */
  onSwipeUp: () => void;
  onTap: () => void;
  ref?: Ref<SwipeCardHandle>;
}

const THRESHOLD = 110;
const UP_THRESHOLD = 120;

export function SwipeCard({ item, groupCount, x, onSwiped, onIntent, onSwipeUp, onTap, ref }: Props) {
  const { width } = useWindowDimensions();
  const y = useSharedValue(0);
  const intent = useSharedValue<Intent>(null);
  const out = width * 1.3;

  const fling = (dir: SwipeDir) => {
    "worklet";
    const done = () => {
      "worklet";
      scheduleOnRN(onSwiped, dir);
    };
    if (dir === "up") {
      y.value = withTiming(-1100, { duration: 320 }, (f) => f && done());
    } else {
      x.value = withTiming(dir === "right" ? out : -out, { duration: 260 }, (f) => f && done());
    }
  };

  const reset = () => {
    "worklet";
    x.value = withSpring(0, { damping: 16, stiffness: 180 });
    y.value = withSpring(0, { damping: 16, stiffness: 180 });
    intent.value = null;
    scheduleOnRN(onIntent, null);
  };

  useImperativeHandle(ref, () => ({ fling: (dir) => fling(dir) }));

  const pan = Gesture.Pan()
    .minDistance(12)
    .onUpdate((e) => {
      const vertical = e.translationY < 0 && Math.abs(e.translationY) > Math.abs(e.translationX);
      x.value = e.translationX;
      y.value = vertical ? e.translationY : e.translationY * 0.15;
      const next: Intent =
        vertical && e.translationY < -UP_THRESHOLD
          ? "later"
          : e.translationX > THRESHOLD
            ? "keep"
            : e.translationX < -THRESHOLD
              ? "delete"
              : null;
      if (next !== intent.value) {
        intent.value = next;
        scheduleOnRN(onIntent, next);
      }
    })
    .onEnd((e) => {
      const vertical = Math.abs(e.translationY) > Math.abs(e.translationX);
      if (vertical && (e.translationY < -UP_THRESHOLD || e.velocityY < -1000)) {
        reset();
        scheduleOnRN(onSwipeUp);
      } else if (!vertical && (x.value > THRESHOLD || e.velocityX > 900)) fling("right");
      else if (!vertical && (x.value < -THRESHOLD || e.velocityX < -900)) fling("left");
      else reset();
    });

  const tap = Gesture.Tap().onEnd(() => {
    scheduleOnRN(onTap);
  });

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { rotate: `${interpolate(x.value, [-width, width], [-12, 12], Extrapolation.CLAMP)}deg` },
    ],
  }));

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <Animated.View testID="review-card" style={[styles.card, style]}>
        <CardFace item={item} groupCount={groupCount} />
      </Animated.View>
    </GestureDetector>
  );
}

export function CardFace({ item, groupCount }: { item: MediaItem; groupCount?: number }) {
  const date = new Date(item.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  return (
    <>
      <Image source={{ uri: item.thumb }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={30} />
      <View style={[StyleSheet.absoluteFill, styles.dim]} />
      <Image
        source={{ uri: item.kind === "video" ? item.thumb : item.uri }}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        transition={200}
        recyclingKey={item.id}
      />
      {item.kind === "video" && (
        <View style={styles.playWrap} pointerEvents="none">
          <View style={styles.play}>
            <PlayIcon size={26} weight="fill" color={colors.onSurfaceInverse} />
          </View>
        </View>
      )}
      {groupCount ? (
        <View style={styles.groupRow} pointerEvents="none" testID="review-group-overlay">
          <View style={styles.meta}>
            <AppText variant="caption" color={colors.onSurface}>
              View all
            </AppText>
          </View>
          <View style={[styles.meta, styles.groupCount]}>
            <AppText variant="caption" color={colors.onSurface} testID="review-group-count">
              {groupCount}
            </AppText>
            <StackIcon size={14} weight="fill" color={colors.onSurface} />
          </View>
        </View>
      ) : (
      <View style={styles.metaWrap} pointerEvents="none">
        <View style={styles.meta}>
          <AppText variant="caption" color={colors.muted}>
            {labelFor(item.source)} · {date}
            {item.kind === "gif" ? " · GIF" : ""}
          </AppText>
        </View>
      </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 2,
    overflow: "hidden",
    backgroundColor: colors.surfaceTertiary,
  },
  dim: { backgroundColor: colors.scrimSoft },
  playWrap: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  play: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surfaceInverse,
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 4,
  },
  groupRow: {
    position: "absolute",
    left: space.md,
    right: space.md,
    bottom: space.md,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  groupCount: { flexDirection: "row", alignItems: "center", gap: space.xs },
  metaWrap: { position: "absolute", left: 0, right: 0, bottom: space.md, alignItems: "center" },
  meta: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
  },
});
