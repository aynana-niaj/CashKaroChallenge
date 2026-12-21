import { LinearGradient } from "expo-linear-gradient";
import { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { haptic } from "@/src/haptics";
import { Choice } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

import { AppText } from "../AppText";
import { CaretDoubleUpIcon, CheckIcon, XIcon } from "../icons";

interface Props {
  active: Choice | null;
  onPress: (c: Choice) => void;
  disabled?: boolean;
  /** Group size, shown as "Keep (5)". */
  count?: number;
  /** Replaces the Later button (e.g. a "2/5" counter). */
  middle?: ReactNode;
}

const config = {
  delete: { label: "Delete", start: colors.deleteStart, end: colors.deleteEnd, text: colors.coral },
  keep: { label: "Keep", start: colors.keepStart, end: colors.keepEnd, text: colors.keepText },
} as const;

function DecisionButton({ kind, active, onPress, disabled, count }: { kind: "delete" | "keep"; active: boolean; onPress: () => void; disabled?: boolean; count?: number }) {
  const c = config[kind];
  const fg = active ? colors.onSurface : c.text;
  const Icon = kind === "delete" ? XIcon : CheckIcon;
  return (
    <Pressable
      testID={`review-${kind}-button`}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => [styles.decision, { borderColor: c.end, transform: [{ scale: pressed ? 0.96 : 1 }] }]}
    >
      {active && (
        <LinearGradient colors={[c.start, c.end]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      )}
      <View style={styles.decisionContent}>
        <Icon size={18} weight="bold" color={fg} />
        <AppText variant="label" color={fg}>
          {count ? `${c.label} (${count})` : c.label}
        </AppText>
      </View>
    </Pressable>
  );
}

/** Delete / For later / Keep. Outline at rest, filled while chosen or dragged toward. */
export function ReviewActions({ active, onPress, disabled, count, middle }: Props) {
  const press = (c: Choice) => {
    haptic.light();
    onPress(c);
  };
  return (
    <View style={styles.row}>
      <DecisionButton kind="delete" active={active === "delete"} onPress={() => press("delete")} disabled={disabled} count={count} />
      {middle ?? (
      <Pressable
        testID="review-later-button"
        accessibilityRole="button"
        disabled={disabled}
        onPress={() => press("later")}
        hitSlop={{ top: 4, bottom: 4 }}
        style={({ pressed }) => [styles.later, (pressed || active === "later") && styles.laterOn]}
      >
        <CaretDoubleUpIcon size={18} color={colors.onSurface} />
        <AppText variant="label">Later</AppText>
      </Pressable>
      )}
      <DecisionButton kind="keep" active={active === "keep"} onPress={() => press("keep")} disabled={disabled} count={count} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.lg },
  decision: {
    flex: 1,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1.2,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
  },
  // Positioned so the icon stays above the absolute gradient fill (web stacking).
  decisionContent: { position: "relative", flexDirection: "row", alignItems: "center", gap: space.sm },
  later: {
    height: 40,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
  },
  laterOn: { backgroundColor: colors.surfaceTertiary },
});
