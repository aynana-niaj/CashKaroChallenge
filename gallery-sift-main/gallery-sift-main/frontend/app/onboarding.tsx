import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/src/components/AppText";
import { Button } from "@/src/components/Button";
import { ChipRow } from "@/src/components/Chips";
import { TextField } from "@/src/components/TextField";
import { canUseDeviceGallery } from "@/src/media/device";
import { BatchSize, useSift } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

const BG = "https://images.pexels.com/photos/9456717/pexels-photo-9456717.jpeg?auto=compress&cs=tinysrgb&h=1200";

const SIZES: { value: BatchSize; label: string }[] = [
  { value: 5, label: "5 a day" },
  { value: 10, label: "10 a day" },
  { value: 20, label: "20 a day" },
];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { updateProfile, requestAccess } = useSift();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [size, setSize] = useState<BatchSize>(10);
  const [access, setAccess] = useState<"idle" | "denied" | "blocked">("idle");

  const finish = () => {
    updateProfile({ name: name.trim(), batchSize: size, onboarded: true });
    router.replace("/(tabs)");
  };

  const ask = async () => {
    const p = await requestAccess();
    if (p === "granted") finish();
    else setAccess(p === "blocked" ? "blocked" : "denied");
  };

  return (
    <View style={styles.root}>
      <Image source={{ uri: BG }} style={StyleSheet.absoluteFill} contentFit="cover" transition={600} />
      <LinearGradient colors={[colors.scrimSoft, colors.surface]} locations={[0, 0.62]} style={StyleSheet.absoluteFill} />
      <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.lg }]}
      >
        <View style={styles.spacer} />
        <Animated.View key={step} entering={FadeInDown.duration(450)} style={styles.step}>
          {step === 0 && (
            <>
              <AppText variant="caption" color={colors.coral}>
                SIFT
              </AppText>
              <AppText variant="display">Lighter phone,{"\n"}calmer mind.</AppText>
              <AppText color={colors.muted}>Sort a few photos a day. Free space and keep only what matters.</AppText>
              <TextField
                testID="onboarding-name-input"
                shape="pill"
                value={name}
                onChangeText={setName}
                placeholder="What should we call you?"
                maxLength={24}
                returnKeyType="next"
                onSubmitEditing={() => setStep(1)}
              />
              <Button testID="onboarding-next-button" label="Continue" onPress={() => setStep(1)} />
            </>
          )}
          {step === 1 && (
            <>
              <AppText variant="title">How many a day?</AppText>
              <AppText color={colors.muted}>Small piles make a lasting habit. You can change this later.</AppText>
              <View style={styles.chips}>
                <ChipRow scroll={false} options={SIZES} value={size} onChange={setSize} testIDPrefix="onboarding-size" />
              </View>
              <Button testID="onboarding-size-next" label="Continue" onPress={() => setStep(2)} />
            </>
          )}
          {step === 2 && (
            <>
              <AppText variant="title">Your gallery, your phone</AppText>
              <AppText color={colors.muted}>
                Sift needs gallery access to pick your daily pile. Nothing is uploaded, ever.
              </AppText>
              {!canUseDeviceGallery && (
                <Animated.View entering={FadeIn} style={styles.note} testID="onboarding-sample-note">
                  <AppText variant="caption" color={colors.onSurfaceTertiary}>
                    This preview uses sample photos. Install the app to sort your own.
                  </AppText>
                </Animated.View>
              )}
              {access !== "idle" && (
                <AppText testID="onboarding-access-denied" color={colors.coral}>
                  {access === "blocked" ? "Access is off. Turn it on in settings to continue." : "Sift can't pick a pile without access."}
                </AppText>
              )}
              {access === "blocked" ? (
                <Button testID="onboarding-open-settings" label="Open settings" onPress={() => Linking.openSettings()} />
              ) : (
                <Button testID="onboarding-allow-button" label={access === "denied" ? "Try again" : "Allow access"} onPress={ask} />
              )}
              <Button testID="onboarding-skip-button" variant="ghost" label="Not now" onPress={finish} />
            </>
          )}
        </Animated.View>
        <View style={styles.dots}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, i === step && styles.dotOn]} />
          ))}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  content: { flexGrow: 1, paddingHorizontal: space.xl, gap: space.xl },
  spacer: { flex: 1, minHeight: 160 },
  step: { gap: space.lg },
  chips: { flexDirection: "row", gap: space.sm, flexWrap: "wrap" },
  note: { padding: space.md, borderRadius: radius.md, backgroundColor: colors.surfaceTertiary },
  dots: { flexDirection: "row", gap: space.sm, justifyContent: "center" },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.borderStrong },
  dotOn: { width: 20, backgroundColor: colors.coral },
});
