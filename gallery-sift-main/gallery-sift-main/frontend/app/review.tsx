import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { BackHandler, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, interpolate, useAnimatedStyle, useSharedValue, Extrapolation, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/src/components/AppText";
import { Button } from "@/src/components/Button";
import { EmptyState } from "@/src/components/EmptyState";
import { FullscreenPreview } from "@/src/components/FullscreenPreview";
import { ArrowCounterClockwiseIcon, ArrowLeftIcon, LeafIcon } from "@/src/components/icons";
import { ProgressBar } from "@/src/components/ProgressBar";
import { LaterSheet, laterLabel } from "@/src/components/review/LaterSheet";
import { ReviewActions } from "@/src/components/review/ReviewActions";
import { CardFace, Intent, SwipeCard, SwipeCardHandle, SwipeDir } from "@/src/components/review/SwipeCard";
import { Sheet } from "@/src/components/Sheet";
import { haptic } from "@/src/haptics";
import { MediaItem } from "@/src/media/types";
import { usePileProgress } from "@/src/store/selectors";
import { Choice, isReviewed, useSift } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

const GLOW = 90;

export default function Review() {
  const insets = useSafeAreaInsets();
  const { byId, decide, decideMany, undo, canUndo, profile, updateProfile, extraToday, groupOf, groupMembers, decisions } = useSift();
  const cardRef = useRef<SwipeCardHandle>(null);
  const x = useSharedValue(0);
  const [intent, setIntent] = useState<Choice | null>(null);
  const [laterOpen, setLaterOpen] = useState(false);
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState<number | null>(null);
  const [extraMile, setExtraMile] = useState<"back" | "empty" | null>(null);
  const pendingLater = useRef<number | null>(null);
  const busy = useRef(false);
  const startExtra = useRef(extraToday);

  const progress = usePileProgress();
  const { remaining, done, total } = progress;
  const current = remaining[0] ? byId.get(remaining[0])! : null;
  const next = remaining[1] ? byId.get(remaining[1]) : undefined;
  const sessionExtra = extraToday - startExtra.current;

  // Similar-photo group behind a pile slot: its members that still need a decision.
  const unreviewedGroup = (id?: string) => {
    const g = id ? groupOf.get(id) : undefined;
    const list = g ? (groupMembers.get(g) ?? []).filter((m) => byId.has(m) && !isReviewed(decisions[m])) : [];
    return list.length >= 2 ? { gid: g!, ids: list } : null;
  };
  const currentGroup = unreviewedGroup(current?.id);
  const nextGroup = unreviewedGroup(next?.id);

  const goBack = useCallback(() => {
    if (progress.flow && sessionExtra > 0) setExtraMile("back");
    else router.back();
  }, [progress.flow, sessionExtra]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        goBack();
        return true;
      });
      return () => sub.remove();
    }, [goBack]),
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((t) => (t === msg ? null : t)), 1800);
  };

  const commit = (choice: Choice, laterDays?: number) => {
    if (!current) return;
    haptic.medium();
    const { finishedBatch, checkpoint } = currentGroup
      ? decideMany(current.id, Object.fromEntries(currentGroup.ids.map((m) => [m, choice])), laterDays)
      : decide(current.id, choice, laterDays);
    x.value = 0;
    setIntent(null);
    busy.current = false;
    if (choice === "later" && laterDays) showToast(`Back in ${laterLabel(laterDays)}`);
    if (progress.flow) {
      if (checkpoint) {
        haptic.success();
        setCelebrate(checkpoint);
        setTimeout(() => setCelebrate(null), 2600);
      } else if (choice !== "later" && done + 1 === total) {
        showToast(`Pile ${progress.pileNo} sorted`);
      }
      if (finishedBatch) setExtraMile("empty");
      return;
    }
    if (finishedBatch) router.replace({ pathname: "/done", params: { daily: "1" } });
  };

  const onSwiped = (dir: SwipeDir) => {
    if (dir === "up") commit("later", pendingLater.current ?? 7);
    else commit(dir === "right" ? "keep" : "delete");
  };

  const act = (choice: Choice) => {
    if (!current || busy.current) return;
    if (choice === "later") {
      if (profile.laterDays) {
        busy.current = true;
        pendingLater.current = profile.laterDays;
        setIntent("later");
        cardRef.current?.fling("up");
      } else setLaterOpen(true);
      return;
    }
    busy.current = true;
    setIntent(choice);
    cardRef.current?.fling(choice === "keep" ? "right" : "left");
  };

  const onIntent = (i: Intent) => {
    if (i) haptic.light();
    setIntent(i);
  };

  const leftGlow = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [-160, 0], [1, 0], Extrapolation.CLAMP) }));
  const rightGlow = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [0, 160], [0, 1], Extrapolation.CLAMP) }));
  const nextStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(Math.abs(x.value), [0, 200], [0.94, 1], Extrapolation.CLAMP) }],
    opacity: interpolate(Math.abs(x.value), [0, 200], [0.5, 1], Extrapolation.CLAMP),
  }));

  return (
    <View style={styles.root}>
      <Animated.View pointerEvents="none" style={[styles.glow, styles.glowLeft, leftGlow]}>
        <LinearGradient colors={[colors.deleteGlow, colors.transparent]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.glow, styles.glowRight, rightGlow]}>
        <LinearGradient colors={[colors.transparent, colors.keepGlow]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      </Animated.View>

      <View style={[styles.top, { paddingTop: insets.top + space.lg }]}>
        <Pressable testID="review-back-button" accessibilityLabel="Back" onPress={goBack} hitSlop={8} style={styles.iconBtn}>
          <ArrowLeftIcon size={22} color={colors.onSurface} />
        </Pressable>
        <View style={styles.flex}>
          <ProgressBar testID="review-progress-bar" value={total ? done / total : 0} />
        </View>
        <View style={styles.countWrap}>
          <AppText testID="review-count" variant="label" style={styles.count}>
            {Math.min(done + 1, total)}/{total}
          </AppText>
          {progress.flow && (
            <AppText testID="review-pile-number" variant="caption" color={colors.muted} style={styles.count}>
              Pile {progress.pileNo}
            </AppText>
          )}
        </View>
        <Pressable
          testID="review-undo-button"
          accessibilityLabel="Undo"
          disabled={!canUndo}
          onPress={() => {
            haptic.light();
            undo();
          }}
          hitSlop={8}
          style={[styles.iconBtn, !canUndo && styles.disabled]}
        >
          <ArrowCounterClockwiseIcon size={20} color={colors.onSurface} />
        </Pressable>
      </View>

      <View style={styles.deck}>
        {current ? (
          <>
            {next && (
              <Animated.View style={[styles.nextCard, nextStyle]}>
                <CardFace item={next} groupCount={nextGroup?.ids.length} />
              </Animated.View>
            )}
            <SwipeCard
              key={current.id}
              ref={cardRef}
              item={current}
              x={x}
              onSwiped={onSwiped}
              onIntent={onIntent}
              onSwipeUp={() => act("later")}
              groupCount={currentGroup?.ids.length}
              onTap={() =>
                currentGroup
                  ? router.push({ pathname: "/group", params: { gid: currentGroup.gid, slot: current.id } })
                  : setPreview(current)
              }
            />
          </>
        ) : (
          <EmptyState
            testID="review-empty"
            title="Nothing to sort"
            body="Your pile is empty."
            action={{ label: "Back to home", onPress: () => router.replace("/(tabs)"), testID: "review-empty-home" }}
          />
        )}
        {toast && (
          <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.toast} testID="review-toast">
            <AppText variant="label">{toast}</AppText>
          </Animated.View>
        )}
        {celebrate && (
          <Animated.View entering={ZoomIn.springify().damping(12)} exiting={FadeOut} style={styles.celebrate} pointerEvents="none" testID="review-checkpoint">
            <LeafIcon size={36} weight="fill" color={colors.success} />
            <AppText variant="title">Well done!</AppText>
            <AppText color={colors.muted} style={styles.centerText}>
              {celebrate} extra sorted today. Your gallery thanks you.
            </AppText>
          </Animated.View>
        )}
      </View>

      <View style={{ paddingBottom: insets.bottom + space.lg }}>
        <ReviewActions active={intent} onPress={act} disabled={!current} count={currentGroup?.ids.length} />
      </View>

      <LaterSheet
        visible={laterOpen}
        onClose={() => setLaterOpen(false)}
        onPick={(days, remember) => {
          setLaterOpen(false);
          if (remember) updateProfile({ laterDays: days });
          pendingLater.current = days;
          busy.current = true;
          setIntent("later");
          cardRef.current?.fling("up");
        }}
      />
      <FullscreenPreview item={preview} onClose={() => setPreview(null)} />
      <Sheet visible={!!extraMile} onClose={() => (extraMile === "empty" ? router.dismissTo("/(tabs)") : setExtraMile(null))} testID="extra-mile-sheet">
        <View style={styles.mileHero}>
          <LeafIcon size={36} weight="fill" color={colors.success} />
          <AppText variant="heading" style={styles.centerText}>
            {extraMile === "empty" ? "All sorted here" : "You went the extra mile"}
          </AppText>
          <AppText color={colors.muted} style={styles.centerText} testID="extra-mile-count">
            {sessionExtra} more sorted beyond today&apos;s goal. One more step to a calm, organised gallery.
          </AppText>
        </View>
        <View style={styles.mileActions}>
          {extraMile === "back" && (
            <Button testID="extra-mile-keep-going" variant="secondary" label="Keep sorting" onPress={() => setExtraMile(null)} style={styles.flex} />
          )}
          <Button
            testID="extra-mile-home"
            label="Back to home"
            onPress={() => {
              setExtraMile(null);
              router.dismissTo("/(tabs)");
            }}
            style={styles.flex}
          />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  top: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.sm, paddingBottom: space.md },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.35 },
  flex: { flex: 1 },
  count: { minWidth: 40, textAlign: "right" },
  countWrap: { alignItems: "flex-end" },
  celebrate: {
    position: "absolute",
    alignSelf: "center",
    top: "30%",
    alignItems: "center",
    gap: space.sm,
    padding: space.xl,
    marginHorizontal: space.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary,
  },
  centerText: { textAlign: "center" },
  mileHero: { alignItems: "center", gap: space.sm },
  mileActions: { flexDirection: "row", gap: space.md },
  deck: { flex: 1, marginHorizontal: space.lg, marginBottom: space.lg },
  nextCard: { ...StyleSheet.absoluteFillObject, borderRadius: 2, overflow: "hidden", backgroundColor: colors.surfaceTertiary },
  glow: { position: "absolute", top: 0, bottom: 0, width: GLOW },
  glowLeft: { left: 0 },
  glowRight: { right: 0 },
  toast: {
    position: "absolute",
    alignSelf: "center",
    top: space.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
  },
});
