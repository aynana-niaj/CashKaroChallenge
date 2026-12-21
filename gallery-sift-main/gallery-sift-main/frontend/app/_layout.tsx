import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { LogBox, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/src/components/error-boundary";
import { SiftProvider } from "@/src/store/sift";
import { colors } from "@/src/theme";

LogBox.ignoreAllLogs(true);
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts({
    "Geist-Regular": require("../assets/fonts/Geist-Regular.ttf"),
    "Geist-Medium": require("../assets/fonts/Geist-Medium.ttf"),
    "Geist-SemiBold": require("../assets/fonts/Geist-SemiBold.ttf"),
  });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <KeyboardProvider>
            <SiftProvider>
              <StatusBar style="light" />
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface }, animation: "fade" }}>
                <Stack.Screen name="review" options={{ animation: "slide_from_bottom", gestureEnabled: false }} />
                <Stack.Screen name="done" options={{ animation: "fade", gestureEnabled: false }} />
                <Stack.Screen name="viewer" options={{ animation: "fade" }} />
                <Stack.Screen name="collection/[key]" options={{ animation: "slide_from_right" }} />
                <Stack.Screen name="bin" options={{ animation: "slide_from_right" }} />
                <Stack.Screen name="settings" options={{ animation: "slide_from_right" }} />
                <Stack.Screen name="group" options={{ animation: "slide_from_bottom", gestureEnabled: false }} />
              </Stack>
            </SiftProvider>
          </KeyboardProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
});
