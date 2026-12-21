import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/src/components/AppText";
import { Button } from "@/src/components/Button";
import { ArrowCounterClockwiseIcon, XIcon } from "@/src/components/icons";
import { MediaView } from "@/src/components/MediaView";
import { LaterSheet, laterLabel } from "@/src/components/review/LaterSheet";
import { ReviewActions } from "@/src/components/review/ReviewActions";
import { haptic } from "@/src/haptics";
import { labelFor } from "@/src/media/catalog";
import { Decision, MediaItem } from "@/src/media/types";
import { Choice, useSift } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

function statusText(d?: Decision) {
  if (!d) return "Not reviewed";
  if (d.status === "kept") return "Kept";
  if (d.status === "binned") return "In the bin";
  if (d.status === "later") return d.until > Date.now() ? `Back on ${new Date(d.until).toLocaleDateString()}` : "Not reviewed";
  return "";
}

export default function Viewer() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { index } = useLocalSearchParams<{ index?: string }>();
  const { viewerIds, byId, decisions, decide, restore, revert, profile, updateProfile } = useSift();
  const list = useMemo(() => viewerIds.map((id) => byId.get(id)).filter(Boolean) as MediaItem[], [viewerIds, byId]);
  const [current, setCurrent] = useState(Math.min(Number(index ?? 0), Math.max(0, list.length - 1)));
  const [chrome, setChrome] = useState(true);
  const [laterOpen, setLaterOpen] = useState(false);
  const [flash, setFlash] = useState<{ msg: string; undo?: { id: string; index: number; prev?: Decision } } | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listRef = useRef<FlatList<MediaItem>>(null);
  const item = list[current];
  const decision = item ? decisions[item.id] : undefined;

  const say = (msg: string, undo?: { id: string; index: number; prev?: Decision }) => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
    setFlash({ msg, undo });
    flashTimer.current = setTimeout(() => setFlash(null), undo ? 3500 : 1500);
  };

  const goTo = (i: number) => {
    listRef.current?.scrollToIndex({ index: i, animated: true });
    setCurrent(i);
  };

  const advance = () => {
    if (current < list.length - 1) goTo(current + 1);
  };

  const act = (choice: Choice, days?: number) => {
    if (!item) return;
    if (choice === "later" && !days) {
      if (profile.laterDays) return act("later", profile.laterDays);
      return setLaterOpen(true);
    }
    haptic.medium();
    const undo = { id: item.id, index: current, prev: decisions[item.id] };
    decide(item.id, choice, days);
    say(choice === "keep" ? "Kept" : choice === "delete" ? "Moved to bin" : `Back in ${laterLabel(days!)}`, undo);
    advance();
  };

  const undoLast = () => {
    const u = flash?.undo;
    if (!u) return;
    haptic.light();
    revert(u.id, u.prev);
    setFlash(null);
    goTo(u.index);
  };

  if (!item) {
    return (
      <View style={[styles.root, styles.center]}>
        <Button testID="viewer-close-empty" label="Close" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={styles.root} testID="viewer-screen">
      <FlatList
        ref={listRef}
        data={list}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={current}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        keyExtractor={(i) => i.id}
        windowSize={3}
        onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item: it, index: i }) => (
          <Pressable testID={`viewer-page-${i}`} style={{ width, height }} onPress={() => setChrome((c) => !c)}>
            {i === current ? (
              <MediaView item={it} />
            ) : (
              <Image source={{ uri: it.thumb }} style={StyleSheet.absoluteFill} contentFit="contain" />
            )}
          </Pressable>
        )}
      />

      {chrome && (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={[styles.top, { paddingTop: insets.top + space.lg }]} pointerEvents="box-none">
          <Pressable testID="viewer-close-button" accessibilityLabel="Close" onPress={() => router.back()} style={styles.round}>
            <XIcon size={20} color={colors.onSurface} />
          </Pressable>
          <View style={styles.info}>
            <AppText variant="label">
              {current + 1} of {list.length}
            </AppText>
            <AppText variant="caption" color={colors.muted} testID="viewer-status">
              {labelFor(item.source)} · {statusText(decision)}
            </AppText>
          </View>
        </Animated.View>
      )}

      {flash && (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={[styles.flash, { top: insets.top + 72 }]} testID="viewer-toast">
          <AppText variant="label">{flash.msg}</AppText>
          {flash.undo && (
            <Pressable testID="viewer-toast-undo" onPress={undoLast} hitSlop={12}>
              <AppText variant="label" style={styles.undoText}>
                Undo
              </AppText>
            </Pressable>
          )}
        </Animated.View>
      )}

      {chrome && (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={[styles.bottom, { paddingBottom: insets.bottom + space.lg }]}>
          {decision?.status === "binned" ? (
            <Button
              testID="viewer-restore-button"
              label="Restore"
              icon={<ArrowCounterClockwiseIcon size={18} color={colors.onSurfaceInverse} />}
              onPress={() => {
                restore([item.id]);
                say("Restored");
              }}
              style={styles.restore}
            />
          ) : (
            <ReviewActions active={decision?.status === "kept" ? "keep" : decision?.status === "later" && decision.until > Date.now() ? "later" : null} onPress={(c) => act(c)} />
          )}
        </Animated.View>
      )}

      <LaterSheet
        visible={laterOpen}
        onClose={() => setLaterOpen(false)}
        onPick={(days, remember) => {
          setLaterOpen(false);
          if (remember) updateProfile({ laterDays: days });
          act("later", days);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  center: { alignItems: "center", justifyContent: "center" },
  top: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingBottom: space.md,
    backgroundColor: colors.scrimSoft,
  },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.glass, alignItems: "center", justifyContent: "center" },
  info: { flex: 1 },
  flash: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
  },
  undoText: { textDecorationLine: "underline" },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: space.md, backgroundColor: colors.scrimSoft },
  restore: { marginHorizontal: space.lg },
});
