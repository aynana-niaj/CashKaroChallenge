import { router } from "expo-router";
import { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, space } from "@/src/theme";

import { AppText } from "./AppText";
import { ArrowLeftIcon } from "./icons";

/** Sticky screen header for stack screens (no native header). */
export function ScreenHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + space.lg }]}>
      <Pressable
        testID="header-back-button"
        accessibilityLabel="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        hitSlop={8}
        style={styles.back}
      >
        <ArrowLeftIcon size={22} color={colors.onSurface} />
      </Pressable>
      <View style={styles.titles}>
        <AppText variant="bodyMedium" numberOfLines={1} testID="header-title">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.muted}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.sm,
    paddingBottom: space.sm,
    backgroundColor: colors.surface,
  },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  titles: { flex: 1 },
});
