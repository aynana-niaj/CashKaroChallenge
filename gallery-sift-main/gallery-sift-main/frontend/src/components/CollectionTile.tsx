import { Image } from "expo-image";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { colors, space } from "@/src/theme";

import { AppText } from "./AppText";

interface Props {
  title: string;
  count: number;
  cover?: string;
  width: number;
  index?: number;
  onPress: () => void;
  testID?: string;
  showCount?: boolean;
}

export function CollectionTile({ title, count, cover, width, index = 0, onPress, testID, showCount = true }: Props) {
  return (
    <Animated.View entering={FadeInDown.delay(60 * index).duration(400)} style={{ width }}>
      <Pressable testID={testID} onPress={onPress} style={({ pressed }) => [styles.wrap, { opacity: pressed ? 0.8 : 1 }]}>
        <View style={[styles.cover, { height: width }]}>
          {cover ? <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
        </View>
        <View style={styles.meta}>
          <AppText variant="body" numberOfLines={1} style={styles.title}>
            {title}
          </AppText>
          {showCount && (
            <AppText variant="caption" color={colors.muted}>
              {count}
            </AppText>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  cover: { borderRadius: 8, overflow: "hidden", backgroundColor: colors.surfaceTertiary },
  meta: { flexDirection: "row", alignItems: "center", gap: space.xs },
  title: { flexShrink: 1 },
});
