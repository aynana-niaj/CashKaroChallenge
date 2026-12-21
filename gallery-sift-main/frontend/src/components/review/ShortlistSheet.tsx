import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/src/components/AppText";
import { Button } from "@/src/components/Button";
import { Chip } from "@/src/components/Chips";
import { Sheet } from "@/src/components/Sheet";
import { KEEP_RANGES, KeepRange, ShortlistCriteria } from "@/src/media/shortlist";
import { colors, radius, space } from "@/src/theme";

interface Props {
  visible: boolean;
  groupSize: number;
  manual: boolean;
  onClose: () => void;
  onShortlist: (keepRange: KeepRange, criteria: ShortlistCriteria) => void;
}

export function ShortlistSheet({ visible, groupSize, manual, onClose, onShortlist }: Props) {
  const [keepRange, setKeepRange] = useState<KeepRange>("1-2");
  const [bestQuality, setBestQuality] = useState(true);
  const [removeRepeats, setRemoveRepeats] = useState(true);
  const canShortlist = bestQuality || removeRepeats;

  useEffect(() => {
    if (!visible) return;
    setKeepRange("1-2");
    setBestQuality(true);
    setRemoveRepeats(true);
  }, [visible]);

  return (
    <Sheet visible={visible} onClose={onClose} testID="shortlist-sheet">
      <AppText variant="heading">Let Sift shortlist the best photos</AppText>
      <AppText color={colors.muted}>Sift will keep the best shots in this set and mark the rest for deletion.</AppText>
      <View style={styles.block}>
        <AppText variant="caption" color={colors.muted}>
          Number of photos
        </AppText>
        <View style={styles.chips}>
          {KEEP_RANGES.map((o) => (
            <Chip
              key={o.value}
              testID={`shortlist-count-${o.value}`}
              label={o.label}
              selected={keepRange === o.value}
              onPress={() => setKeepRange(o.value)}
            />
          ))}
        </View>
        <AppText variant="caption" color={colors.muted}>
          Up to {Math.min(KEEP_RANGES.find((r) => r.value === keepRange)?.count ?? 2, groupSize)} of {groupSize} will be kept.
        </AppText>
      </View>
      <View style={styles.block}>
        <AppText variant="caption" color={colors.muted}>
          Criteria
        </AppText>
        <View style={styles.chips}>
          <Chip
            testID="shortlist-criteria-quality"
            label="Best quality"
            selected={bestQuality}
            onPress={() => setBestQuality((v) => !v)}
          />
          <Chip
            testID="shortlist-criteria-repeats"
            label="Remove repeats"
            selected={removeRepeats}
            onPress={() => setRemoveRepeats((v) => !v)}
          />
        </View>
      </View>
      {manual && (
        <View style={styles.warn} testID="shortlist-manual-warning">
          <AppText color={colors.onWarning}>This will discard your current manual selection</AppText>
        </View>
      )}
      <Button
        testID="shortlist-now-button"
        label="Shortlist now"
        disabled={!canShortlist}
        onPress={() => onShortlist(keepRange, { bestQuality, removeRepeats })}
      />
      <Button testID="shortlist-cancel-button" variant="secondary" label="Cancel" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  warn: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.warning,
  },
});
