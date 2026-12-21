import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, View } from "react-native";

import { colors, radius, space } from "@/src/theme";

import { AppText } from "./AppText";
import { FireIcon } from "./icons";

export function StreakChip({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <Pressable
      testID="streak-chip"
      accessibilityLabel={`${count} day streak`}
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8 }}
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
    >
      <LinearGradient
        colors={[colors.streakStrokeStart, colors.streakStrokeEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.stroke}
      >
        <View style={styles.inner}>
          <View style={styles.fill}>
            <FireIcon size={16} weight="fill" color={colors.coral} />
            <AppText testID="streak-count" variant="label" color={colors.coral}>
              {count}
            </AppText>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stroke: { borderRadius: radius.pill, padding: 1.2 },
  inner: { borderRadius: radius.pill, backgroundColor: colors.surface, overflow: "hidden" },
  fill: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    height: 29.6,
    paddingHorizontal: space.md,
    backgroundColor: colors.streakFill,
  },
});
