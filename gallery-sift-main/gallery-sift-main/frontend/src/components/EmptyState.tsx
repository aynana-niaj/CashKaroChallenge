import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { Button } from "@/src/components/Button";
import { colors, space } from "@/src/theme";

import { AppText } from "./AppText";

interface Props {
  title: string;
  body?: string;
  image?: string;
  action?: { label: string; onPress: () => void; testID: string };
  testID?: string;
}

export function EmptyState({ title, body, image, action, testID }: Props) {
  return (
    <View testID={testID} style={styles.wrap}>
      {image && <Image source={{ uri: image }} style={styles.image} contentFit="cover" transition={300} />}
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      {body && (
        <AppText color={colors.muted} style={styles.center}>
          {body}
        </AppText>
      )}
      {action && <Button testID={action.testID} label={action.label} onPress={action.onPress} style={styles.btn} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: space.sm, paddingHorizontal: space.xl, paddingVertical: space.xxl },
  image: { width: 160, height: 160, borderRadius: 80, marginBottom: space.lg, opacity: 0.9 },
  center: { textAlign: "center" },
  btn: { marginTop: space.lg },
});
