import { Redirect } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { useSift } from "@/src/store/sift";
import { colors } from "@/src/theme";

export default function Index() {
  const { ready, profile } = useSift();
  if (!ready) {
    return (
      <View style={styles.root}>
        <ActivityIndicator color={colors.muted} />
      </View>
    );
  }
  return <Redirect href={profile.onboarded ? "/(tabs)" : "/onboarding"} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
});
