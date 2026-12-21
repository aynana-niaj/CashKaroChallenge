import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { haptic } from "@/src/haptics";
import { colors, radius, space } from "@/src/theme";

import { AppText } from "../AppText";
import { Chip } from "../Chips";
import { CheckIcon } from "../icons";
import { Sheet } from "../Sheet";

export const LATER_OPTIONS = [
  { days: 1, label: "1 day" },
  { days: 7, label: "1 week" },
  { days: 30, label: "1 month" },
  { days: 365, label: "1 year" },
];

export function laterLabel(days: number) {
  return LATER_OPTIONS.find((o) => o.days === days)?.label ?? `${days} days`;
}

interface Props {
  visible: boolean;
  count?: number;
  onClose: () => void;
  onPick: (days: number, remember: boolean) => void;
}

export function LaterSheet({ visible, count = 1, onClose, onPick }: Props) {
  const [remember, setRemember] = useState(false);
  return (
    <Sheet visible={visible} onClose={onClose} testID="later-sheet">
      <AppText variant="heading">{count > 1 ? `Show these ${count} again in…` : "Show this again in…"}</AppText>
      <View style={styles.chips}>
        {LATER_OPTIONS.map((o) => (
          <Chip
            key={o.days}
            testID={`later-option-${o.days}`}
            label={o.label}
            selected={false}
            onPress={() => {
              onPick(o.days, remember);
              setRemember(false);
            }}
          />
        ))}
      </View>
      <Pressable
        testID="later-remember-checkbox"
        accessibilityRole="checkbox"
        accessibilityState={{ checked: remember }}
        onPress={() => {
          haptic.light();
          setRemember((r) => !r);
        }}
        style={styles.check}
      >
        <View style={[styles.box, remember && styles.boxOn]}>
          {remember && <CheckIcon size={12} weight="bold" color={colors.onBrandPrimary} />}
        </View>
        <AppText color={colors.muted}>Always use this. You can change it in settings.</AppText>
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  check: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 44 },
  box: {
    width: 20,
    height: 20,
    borderRadius: radius.sm - 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  boxOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
});
