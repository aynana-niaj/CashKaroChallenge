import { StyleSheet, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";

import { formatBytes } from "@/src/media/catalog";
import { dayKey, useSift } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

import { AppText } from "./AppText";
import { FireIcon, LeafIcon } from "./icons";
import { Sheet } from "./Sheet";

const DAY = 86_400_000;

function Stat({ label, value, testID, color = colors.onSurface }: { label: string; value: string; testID: string; color?: string }) {
  return (
    <View style={styles.stat}>
      <AppText testID={testID} variant="title" color={color}>
        {value}
      </AppText>
      <AppText variant="caption" color={colors.muted}>
        {label}
      </AppText>
    </View>
  );
}

export function StreakSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { currentStreak, streak, stats, decisions, byId } = useSift();
  const binnedBytes = Object.entries(decisions).reduce(
    (sum, [id, d]) => (d.status === "binned" ? sum + (byId.get(id)?.bytes ?? 0) : sum),
    0,
  );
  const sorted = stats.kept + stats.later + stats.deleted + Object.values(decisions).filter((d) => d.status === "binned").length;
  const week = Array.from({ length: 7 }, (_, i) => {
    const t = Date.now() - (6 - i) * DAY;
    return {
      key: dayKey(t),
      label: new Date(t).toLocaleDateString(undefined, { weekday: "narrow" }),
      done: streak.days.includes(dayKey(t)),
    };
  });

  return (
    <Sheet visible={visible} onClose={onClose} testID="streak-sheet">
      <View style={styles.hero}>
        <Animated.View entering={ZoomIn.springify().damping(12)}>
          <FireIcon size={40} weight="fill" color={colors.coral} />
        </Animated.View>
        <AppText testID="streak-sheet-days" variant="display">
          {currentStreak} {currentStreak === 1 ? "day" : "days"}
        </AppText>
        <AppText color={colors.muted}>
          {currentStreak > 0 ? "Finish today's pile to keep it going." : "Finish a daily pile to start a streak."}
        </AppText>
      </View>

      <View style={styles.week}>
        {week.map((d) => (
          <View key={d.key} style={styles.day}>
            <View style={[styles.dot, d.done && styles.dotOn]}>
              {d.done && <FireIcon size={14} weight="fill" color={colors.onBrandPrimary} />}
            </View>
            <AppText variant="caption" color={colors.muted}>
              {d.label}
            </AppText>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        <Stat testID="stat-sorted" label="Sorted" value={String(sorted)} />
        <Stat testID="stat-kept" label="Kept" value={String(stats.kept)} color={colors.keepText} />
        <Stat testID="stat-deleted" label="Deleted" value={String(stats.deleted)} color={colors.coral} />
        <Stat testID="stat-best" label="Best streak" value={String(streak.best)} />
      </View>

      <View style={styles.eco}>
        <LeafIcon size={20} weight="fill" color={colors.success} />
        <AppText style={styles.ecoText} testID="stat-freed">
          {formatBytes(stats.freed)} freed
          {binnedBytes > 0 ? ` · ${formatBytes(binnedBytes)} waiting in the bin` : ""}
        </AppText>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: space.xs },
  week: { flexDirection: "row", justifyContent: "space-between" },
  day: { alignItems: "center", gap: space.xs },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  dotOn: { backgroundColor: colors.brandPrimary },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: space.lg },
  stat: { width: "50%", gap: 2 },
  eco: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceTertiary,
  },
  ecoText: { flex: 1 },
});
