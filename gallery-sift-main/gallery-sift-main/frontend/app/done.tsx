import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/src/components/AppText";
import { Button } from "@/src/components/Button";
import { FireIcon, LeafIcon } from "@/src/components/icons";
import { haptic } from "@/src/haptics";
import { formatBytes } from "@/src/media/catalog";
import { useBinned } from "@/src/store/selectors";
import { isReviewed, useSift } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

const ZEN =
  "https://images.unsplash.com/photo-1755375478369-f0d865a7937d?crop=entropy&cs=srgb&fm=jpg&w=900&q=70";

export default function Done() {
  const insets = useSafeAreaInsets();
  const { daily } = useLocalSearchParams<{ daily?: string }>();
  const { currentStreak, startSorting, batch, decisions } = useSift();
  const binned = useBinned();
  const binBytes = binned.reduce((s, i) => s + i.bytes, 0);
  const isDaily = daily === "1";
  const poolLeft = !!batch?.pool?.some((id) => !isReviewed(decisions[id]));
  const label = poolLeft ? batch?.label : undefined;

  useEffect(() => {
    haptic.success();
  }, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.lg }]} testID="done-screen">
      <View style={styles.body}>
        <Animated.View entering={ZoomIn.duration(700)} style={styles.art}>
          <Image source={{ uri: ZEN }} style={StyleSheet.absoluteFill} contentFit="cover" transition={600} />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(250).duration(500)} style={styles.texts}>
          <AppText variant="title" testID="done-title">
            {isDaily ? "Done for today" : "Pile sorted"}
          </AppText>
          <AppText color={colors.muted} style={styles.center}>
            A little lighter, a little calmer.
          </AppText>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(450).duration(500)} style={styles.pills}>
          {isDaily && currentStreak > 0 && (
            <View style={styles.pill} testID="done-streak">
              <FireIcon size={16} weight="fill" color={colors.coral} />
              <AppText variant="label" color={colors.coral}>
                {currentStreak}-day streak
              </AppText>
            </View>
          )}
          {binned.length > 0 && (
            <Pressable testID="done-bin-link" onPress={() => router.replace("/bin")} style={styles.pill}>
              <LeafIcon size={16} weight="fill" color={colors.success} />
              <AppText variant="label">Free {formatBytes(binBytes)} in the bin</AppText>
            </Pressable>
          )}
        </Animated.View>
      </View>
      <View style={styles.actions}>
        <Button
          testID="done-another-button"
          label={label ? `Continue sorting ${label}` : "Sort another pile"}
          onPress={() => {
            if (startSorting(label ? batch?.pool : undefined, label)) router.replace("/review");
            else router.dismissTo("/(tabs)");
          }}
        />
        <Button testID="done-home-button" variant="secondary" label="Back to home" onPress={() => router.dismissTo("/(tabs)")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface, paddingHorizontal: space.xl },
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.xl },
  art: { width: 200, height: 200, borderRadius: 100, overflow: "hidden", backgroundColor: colors.surfaceSecondary },
  texts: { alignItems: "center", gap: space.sm },
  center: { textAlign: "center" },
  pills: { alignItems: "center", gap: space.sm },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    height: 36,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
  },
  actions: { gap: space.md },
});
