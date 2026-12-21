import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/src/components/AppText";
import { Button } from "@/src/components/Button";
import { CollectionTile } from "@/src/components/CollectionTile";
import { EmptyState } from "@/src/components/EmptyState";
import { CaretRightIcon, CheckIcon, GearIcon, SparkleIcon, TrashIcon } from "@/src/components/icons";
import { ProgressBar } from "@/src/components/ProgressBar";
import { StreakChip } from "@/src/components/StreakChip";
import { StreakSheet } from "@/src/components/StreakSheet";
import { useGridSize } from "@/src/components/useGridSize";
import { formatBytes } from "@/src/media/catalog";
import { onDeviceSortingAvailable } from "@/src/media/classify";
import { usesNativeTabs } from "@/src/navigation";
import { useBinned, useGroups, usePileProgress } from "@/src/store/selectors";
import { dayKey, isReviewed, useSift } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

function PileStack({ uris }: { uris: string[] }) {
  const rot = ["-8deg", "6deg", "0deg"];
  return (
    <View style={styles.stack} testID="batch-pile-preview">
      {uris.slice(0, 3).map((u, i) => (
        <Animated.View
          key={u + i}
          entering={FadeInDown.delay(80 * i).springify().damping(14)}
          style={[styles.stackCard, { transform: [{ rotate: rot[i] }, { translateY: i * -4 }] }]}
        >
          <Image source={{ uri: u }} style={[StyleSheet.absoluteFill, styles.stackImage]} contentFit="cover" transition={200} />
        </Animated.View>
      ))}
    </View>
  );
}

function AccessCard({ blocked, onAllow }: { blocked: boolean; onAllow: () => void }) {
  return (
    <View style={styles.card} testID="gallery-access-card">
      <AppText variant="heading">Let Sift see your gallery</AppText>
      <AppText color={colors.muted}>Sift needs your gallery to pick each day&apos;s pile. Everything stays on your phone.</AppText>
      <Button
        testID="gallery-access-button"
        label={blocked ? "Open settings" : "Allow access"}
        onPress={blocked ? () => Linking.openSettings() : onAllow}
      />
    </View>
  );
}

export default function Today() {
  const insets = useSafeAreaInsets();
  const sift = useSift();
  const { profile, batch, byId, loading, permission, currentStreak, sorting, items } = sift;
  const { categories } = useGroups("all");
  const binned = useBinned();
  const [streakOpen, setStreakOpen] = useState(false);
  const tile = useGridSize(3);
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;

  useEffect(() => {
    sift.ensureTodayBatch();
  }, [sift.ensureTodayBatch, loading, items.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const progress = usePileProgress();
  const { pile, remaining, done, total, finished } = progress;
  const previewUris = (finished ? pile : remaining).map((id) => byId.get(id)!.thumb);
  const binBytes = binned.reduce((s, i) => s + i.bytes, 0);
  const now = Date.now();
  const allSorted = items.length > 0 && !items.some((i) => !isReviewed(sift.decisions[i.id], now));
  const nextUntil = Object.values(sift.decisions).reduce(
    (min, d) => (d.status === "later" && d.until > now && d.until < min ? d.until : min),
    Infinity,
  );
  const nextDays = Math.ceil((nextUntil - now) / 86_400_000);
  const nextReturn = Number.isFinite(nextUntil)
    ? nextDays <= 1
      ? "A photo you saved for later is back tomorrow."
      : `A photo you saved for later is back in ${nextDays} days.`
    : null;

  const startAnother = () => {
    if (sift.startSorting()) router.push("/review");
  };

  const renderBatch = () => {
    if (permission !== "granted" && !sift.demo) {
      return <AccessCard blocked={permission === "blocked"} onAllow={sift.requestAccess} />;
    }
    if (loading) {
      return <View style={[styles.card, styles.skeleton]} testID="batch-loading" />;
    }
    if (items.length === 0) {
      return (
        <View style={styles.card}>
          <EmptyState testID="gallery-empty" title="Your gallery is empty" body="Nothing to sort. Enjoy the calm." />
        </View>
      );
    }
    if (allSorted && (pile.length === 0 || finished)) {
      return (
        <Animated.View entering={FadeIn.duration(400)} style={styles.card} testID="all-caught-up">
          <View style={styles.row}>
            <CheckIcon size={18} weight="bold" color={colors.success} />
            <AppText variant="bodyMedium">All caught up</AppText>
          </View>
          <ProgressBar value={1} color={colors.success} />
          <AppText color={colors.muted}>You&apos;ve sorted every photo on your phone. Lovely and light.</AppText>
          {nextReturn && (
            <AppText variant="caption" color={colors.muted} testID="next-return-label">
              {nextReturn}
            </AppText>
          )}
        </Animated.View>
      );
    }
    if (pile.length === 0 && !progress.flow) {
      return (
        <View style={styles.card} testID="all-caught-up">
          <AppText variant="heading">All caught up</AppText>
          <AppText color={colors.muted}>Every item has been sorted. Lovely and light.</AppText>
        </View>
      );
    }
    return (
      <Animated.View entering={FadeIn.duration(400)} style={styles.card} testID="batch-card">
        <View style={styles.cardTop}>
          <View style={styles.labelRow}>
            <View style={styles.row}>
              {finished && <CheckIcon size={18} weight="bold" color={colors.success} />}
              <AppText variant="bodyMedium" testID="batch-progress-label">
                {finished ? (batch?.daily && batch.date !== dayKey() ? "Pile sorted" : "Done for today") : `${done} of ${total}`}
              </AppText>
            </View>
            {progress.flow && !finished && (
              <AppText variant="caption" color={colors.muted} testID="batch-pile-number">
                Pile {progress.pileNo}
              </AppText>
            )}
          </View>
          <ProgressBar testID="batch-progress-bar" value={finished ? 1 : total ? done / total : 0} color={finished ? colors.success : colors.progress} />
        </View>
        <PileStack uris={previewUris} />
        <AppText color={colors.muted} style={styles.center}>
          {finished
            ? "Nice work. Keep going or come back tomorrow."
            : progress.flow
              ? "Daily goal done. Keep sorting at your own pace."
              : "A small pile from your gallery. Keep, delete or save for later."}
        </AppText>
        {finished ? (
          <Button testID="start-another-button" label="Sort another pile" variant="secondary" size="sm" onPress={startAnother} />
        ) : (
          <Button testID="start-review-button" label={done > 0 || progress.flow ? "Continue" : "Start"} size="sm" onPress={() => router.push("/review")} />
        )}
      </Animated.View>
    );
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + space.lg }]}>
        <AppText variant="title" testID="greeting" numberOfLines={1} style={styles.greeting}>
          {profile.name ? `Hey, ${profile.name}` : "Hey there"}
        </AppText>
        <View style={styles.headerActions}>
          <StreakChip count={currentStreak} onPress={() => setStreakOpen(true)} />
          <Pressable testID="settings-button" accessibilityLabel="Settings" onPress={() => router.push("/settings")} style={styles.iconBtn}>
            <GearIcon size={20} color={colors.onSurface} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomChrome + space.lg }]}
        refreshControl={<RefreshControl refreshing={false} onRefresh={sift.reload} tintColor={colors.muted} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topGroup}>
          {renderBatch()}

          {binned.length > 0 && (
            <Pressable testID="bin-shortcut" onPress={() => router.push("/bin")} style={styles.binRow}>
              <TrashIcon size={20} color={colors.coral} />
              <AppText style={styles.flex}>
                {binned.length} in the bin · free {formatBytes(binBytes)}
              </AppText>
              <CaretRightIcon size={16} color={colors.muted} />
            </Pressable>
          )}
        </View>

        {categories.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <AppText variant="bodyMedium">Collections</AppText>
              {sorting && (
                <View style={styles.row} testID="sorting-progress">
                  <SparkleIcon size={14} color={colors.muted} />
                  <AppText variant="caption" color={colors.muted}>
                    Sorting {sorting.done} of {sorting.total}
                  </AppText>
                </View>
              )}
            </View>
            <View style={styles.grid}>
              {categories.map((g, i) => (
                <CollectionTile
                  key={g.key}
                  testID={`collection-${g.key}`}
                  index={i}
                  width={tile}
                  title={g.label}
                  showCount={false}
                  count={g.items.length}
                  cover={g.items[0]?.thumb}
                  onPress={() => router.push(`/collection/${g.key}`)}
                />
              ))}
            </View>
            {!onDeviceSortingAvailable && !sift.demo && (
              <AppText variant="caption" color={colors.muted}>
                Smart collections fill in as photos are sorted on your phone.
              </AppText>
            )}
          </View>
        )}
      </ScrollView>

      <StreakSheet visible={streakOpen} onClose={() => setStreakOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingBottom: space.md,
    backgroundColor: colors.surface,
  },
  greeting: { flex: 1 },
  iconBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  headerActions: { flexDirection: "row", alignItems: "center" },
  topGroup: { gap: space.lg },
  labelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  content: { paddingHorizontal: space.lg, gap: space.xl, paddingTop: space.sm },
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: 16,
    padding: space.lg,
    gap: space.lg,
  },
  skeleton: { height: 360, opacity: 0.6 },
  cardTop: { gap: space.md },
  row: { flexDirection: "row", alignItems: "center", gap: space.xs },
  center: { textAlign: "center" },
  stack: { height: 180, alignItems: "center", justifyContent: "center" },
  stackCard: {
    position: "absolute",
    width: 128,
    height: 164,
    borderRadius: 6,
    backgroundColor: colors.surfaceTertiary,
    shadowColor: colors.canvas,
    shadowOpacity: 0.55,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  stackImage: { borderRadius: 6 },
  binRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: 52,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
  },
  flex: { flex: 1 },
  section: { gap: space.md },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, rowGap: space.lg },
});
