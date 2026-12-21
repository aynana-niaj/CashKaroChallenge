import { Tabs } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/src/components/AppText";
import { HouseIcon, ImagesIcon } from "@/src/components/icons";
import { haptic } from "@/src/haptics";
import { usesNativeTabs } from "@/src/navigation";
import { colors, space } from "@/src/theme";

const TABS = [
  { name: "index", label: "Today", Icon: HouseIcon, sf: "house.fill" },
  { name: "library", label: "Library", Icon: ImagesIcon, sf: "photo.on.rectangle" },
] as const;

interface TabBarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
}

function PillTabBar({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingBottom: insets.bottom + space.lg }]}>
    <View style={styles.bar}>
      {TABS.map((t) => {
        const route = state.routes.find((r) => r.name === t.name);
        const focused = state.routes[state.index]?.name === t.name;
        return (
          <Pressable
            key={t.name}
            testID={`tab-${t.name === "index" ? "today" : t.name}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={() => {
              if (!focused && route) {
                haptic.light();
                navigateToTab(route.key);
              }
            }}
            style={[styles.tab, focused && styles.tabOn]}
          >
            <t.Icon size={20} weight={focused ? "fill" : "regular"} color={focused ? colors.onSurface : colors.muted} />
            <AppText variant={focused ? "label" : "body"} color={focused ? colors.onSurface : colors.muted}>
              {t.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
    </View>
  );
}

export default function TabsLayout() {
  if (usesNativeTabs) {
    return (
      <NativeTabs>
        {TABS.map((t) => (
          <NativeTabs.Trigger key={t.name} name={t.name}>
            <NativeTabs.Trigger.Icon sf={t.sf} />
            <NativeTabs.Trigger.Label>{t.label}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    );
  }
  return (
    <Tabs
      tabBar={(props) => <PillTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.surface } }}
    >
      <Tabs.Screen name="index" options={{ title: "Today" }} />
      <Tabs.Screen name="library" options={{ title: "Library" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: space.sm, paddingHorizontal: space.lg, backgroundColor: colors.surface },
  bar: {
    flexDirection: "row",
    height: 48,
    padding: space.xs,
    gap: space.xs,
    borderRadius: 8,
    backgroundColor: colors.tabBar,
  },
  tab: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
  },
  tabOn: { backgroundColor: colors.tabSelected },
});
