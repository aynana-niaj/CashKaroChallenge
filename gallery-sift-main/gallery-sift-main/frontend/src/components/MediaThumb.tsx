import { Image } from "expo-image";
import { Pressable, StyleSheet, View } from "react-native";

import { formatDuration } from "@/src/media/catalog";
import { Decision, MediaItem } from "@/src/media/types";
import { colors, radius, space } from "@/src/theme";

import { AppText } from "./AppText";
import { CheckIcon, ClockIcon, PlayIcon, StackIcon, TrashIcon } from "./icons";

interface Props {
  item: MediaItem;
  size: number;
  decision?: Decision;
  selected?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  testID?: string;
  /** Similar-photo group size; shows a stack badge. */
  groupCount?: number;
}

function StatusBadge({ decision }: { decision?: Decision }) {
  if (!decision || decision.status === "deleted") return null;
  const map = {
    kept: { bg: colors.keepEnd, icon: <CheckIcon size={12} weight="bold" color={colors.onSurface} /> },
    later: { bg: colors.surfaceTertiary, icon: <ClockIcon size={12} weight="bold" color={colors.onSurface} /> },
    binned: { bg: colors.deleteEnd, icon: <TrashIcon size={12} weight="bold" color={colors.onSurface} /> },
  } as const;
  const m = map[decision.status];
  return <View style={[styles.badge, { backgroundColor: m.bg }]}>{m.icon}</View>;
}

export function MediaThumb({ item, size, decision, selected, onPress, onLongPress, testID, groupCount }: Props) {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.wrap, { width: size, height: size, opacity: pressed ? 0.8 : 1 }]}
    >
      <Image source={{ uri: item.thumb }} style={StyleSheet.absoluteFill} contentFit="cover" recyclingKey={item.id} transition={150} />
      {item.kind !== "photo" && (
        <View style={styles.kind}>
          {item.kind === "video" && <PlayIcon size={10} weight="fill" color={colors.onSurface} />}
          <AppText variant="caption" color={colors.onSurface}>
            {item.kind === "video" ? formatDuration(item.duration) : "GIF"}
          </AppText>
        </View>
      )}
      {groupCount ? (
        <View style={styles.kind} testID={testID ? `${testID}-group` : undefined}>
          <StackIcon size={12} weight="fill" color={colors.onSurface} />
          <AppText variant="caption" color={colors.onSurface}>
            {groupCount}
          </AppText>
        </View>
      ) : (
        <StatusBadge decision={decision} />
      )}
      {selected && (
        <View style={styles.selected}>
          <View style={styles.tick}>
            <CheckIcon size={14} weight="bold" color={colors.onBrandPrimary} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.sm, overflow: "hidden", backgroundColor: colors.surfaceTertiary },
  kind: {
    position: "absolute",
    left: space.xs,
    bottom: space.xs,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: space.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.scrim,
  },
  badge: {
    position: "absolute",
    top: space.xs,
    right: space.xs,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  selected: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.scrimSoft,
    borderWidth: 2,
    borderColor: colors.brandPrimary,
    borderRadius: radius.sm,
  },
  tick: {
    position: "absolute",
    top: space.xs,
    left: space.xs,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
});
