import { Pressable, ScrollView, StyleSheet } from "react-native";

import { haptic } from "@/src/haptics";
import { colors, radius, space } from "@/src/theme";

import { AppText } from "./AppText";

interface Option<T extends string | number> {
  value: T;
  label: string;
}

interface Props<T extends string | number> {
  options: Option<T>[];
  value: T | null;
  onChange: (v: T) => void;
  testIDPrefix: string;
  scroll?: boolean;
}

export function Chip({
  label,
  selected,
  onPress,
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        haptic.light();
        onPress();
      }}
      style={[styles.chip, selected && styles.chipOn]}
    >
      <AppText variant="label" color={selected ? colors.coral : colors.onSurface}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** Single-select chip row. Scrolls horizontally, never wraps. */
export function ChipRow<T extends string | number>({ options, value, onChange, testIDPrefix, scroll = true }: Props<T>) {
  const chips = options.map((o) => (
    <Chip
      key={String(o.value)}
      testID={`${testIDPrefix}-${o.value}`}
      label={o.label}
      selected={o.value === value}
      onPress={() => onChange(o.value)}
    />
  ));
  if (!scroll) return <>{chips}</>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.row}
      contentContainerStyle={styles.rowContent}
    >
      {chips}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexGrow: 0, height: 56 },
  rowContent: { gap: space.sm, paddingHorizontal: space.lg, alignItems: "center" },
  chip: {
    height: 36,
    flexShrink: 0,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  chipOn: { borderColor: colors.brandPrimary, backgroundColor: colors.streakFill },
});
