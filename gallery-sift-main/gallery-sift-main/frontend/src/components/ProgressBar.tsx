import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from "react-native-reanimated";

import { colors } from "@/src/theme";

interface Props {
  value: number; // 0..1
  height?: number;
  color?: string;
  testID?: string;
}

export function ProgressBar({ value, height = 4, color = colors.progress, testID }: Props) {
  const v = useSharedValue(value);
  useEffect(() => {
    v.value = withTiming(Math.min(1, Math.max(0, value)), { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [value, v]);
  const fill = useAnimatedStyle(() => ({ width: `${v.value * 100}%` }));
  return (
    <View testID={testID} style={[styles.track, { height, borderRadius: height }]}>
      <Animated.View style={[styles.fill, { backgroundColor: color, borderRadius: height }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: "100%", backgroundColor: colors.track, overflow: "hidden" },
  fill: { height: "100%" },
});
