import { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { haptic } from "@/src/haptics";
import { colors, radius, space } from "@/src/theme";

import { AppText } from "./AppText";

type Variant = "primary" | "secondary" | "ghost";

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** "sm": 40pt visual with a 48pt touch area. */
  size?: "md" | "sm";
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const tone: Record<Variant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.surfaceInverse, fg: colors.onSurfaceInverse, border: colors.surfaceInverse },
  secondary: { bg: colors.transparent, fg: colors.onSurface, border: colors.borderStrong },
  ghost: { bg: colors.transparent, fg: colors.onSurface, border: colors.transparent },
};

export function Button({ label, onPress, variant = "primary", icon, loading, disabled, style, testID, size = "md" }: Props) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const t = tone[variant];
  return (
    <AnimatedPressable
      testID={testID}
      accessibilityRole="button"
      disabled={disabled || loading}
      hitSlop={size === "sm" ? { top: 4, bottom: 4 } : undefined}
      onPressIn={() => (scale.value = withSpring(0.97, { damping: 18 }))}
      onPressOut={() => (scale.value = withSpring(1, { damping: 14 }))}
      onPress={() => {
        haptic.light();
        onPress();
      }}
      style={[
        styles.base,
        size === "sm" && styles.sm,
        { backgroundColor: t.bg, borderColor: t.border, opacity: disabled ? 0.45 : 1 },
        anim,
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={t.fg} /> : icon}
      {!loading && (
        <AppText variant="label" color={t.fg}>
          {label}
        </AppText>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: space.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
  },
  sm: { minHeight: 40 },
});
