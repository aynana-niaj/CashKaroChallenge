import { router } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/src/components/AppText";
import { Button } from "@/src/components/Button";
import { ChipRow } from "@/src/components/Chips";
import { CaretDownIcon, CaretRightIcon, CheckIcon } from "@/src/components/icons";
import { LATER_OPTIONS, laterLabel } from "@/src/components/review/LaterSheet";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Sheet } from "@/src/components/Sheet";
import { TextField } from "@/src/components/TextField";
import { haptic } from "@/src/haptics";
import { onDeviceSortingAvailable } from "@/src/media/classify";
import { BatchSize, useSift } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

const SIZES: { value: BatchSize; label: string }[] = [
  { value: 5, label: "5" },
  { value: 10, label: "10" },
  { value: 20, label: "20" },
];

const LATER_CHOICES: { days: number | null; label: string }[] = [
  { days: null, label: "Ask every time" },
  ...LATER_OPTIONS.map((o) => ({ days: o.days as number | null, label: `Always ${o.label}` })),
];

function Section({ title, children, bare }: { title: string; children: React.ReactNode; bare?: boolean }) {
  return (
    <View style={styles.section}>
      <AppText variant="caption" color={colors.muted}>
        {title.toUpperCase()}
      </AppText>
      {bare ? children : <View style={styles.card}>{children}</View>}
    </View>
  );
}

export default function Settings() {
  const insets = useSafeAreaInsets();
  const { profile, updateProfile, permission, demo } = useSift();
  const [name, setName] = useState(profile.name);
  const [batchSize, setBatchSize] = useState<BatchSize>(profile.batchSize);
  const [laterDays, setLaterDays] = useState<number | null>(profile.laterDays);
  const [laterOpen, setLaterOpen] = useState(false);
  const dirty = name.trim() !== profile.name || batchSize !== profile.batchSize || laterDays !== profile.laterDays;

  const save = () => {
    haptic.success();
    updateProfile({ name: name.trim(), batchSize, laterDays });
    router.back();
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title="Settings" />
      <KeyboardAwareScrollView
        bottomOffset={96}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]}
      >
        <Section title="Your name" bare>
          <TextField testID="settings-name-input" value={name} onChangeText={setName} placeholder="Your name" maxLength={24} />
        </Section>

        <Section title="Daily pile">
          <AppText color={colors.muted}>How many items to sort each day.</AppText>
          <View style={styles.chips}>
            <ChipRow scroll={false} options={SIZES} value={batchSize} onChange={setBatchSize} testIDPrefix="settings-batch" />
          </View>
          <AppText variant="caption" color={colors.muted}>
            Applies from your next pile.
          </AppText>
        </Section>

        <Section title="For later" bare>
          <Pressable testID="settings-later-dropdown" accessibilityRole="button" onPress={() => setLaterOpen(true)} style={styles.dropdown}>
            <AppText style={styles.flex} testID="settings-later-value">
              {laterDays ? `Always ${laterLabel(laterDays)}` : "Ask every time"}
            </AppText>
            <CaretDownIcon size={18} color={colors.muted} />
          </Pressable>
        </Section>

        <Section title="Gallery">
          <Pressable testID="settings-bin-row" onPress={() => router.push("/bin")} style={styles.row}>
            <AppText style={styles.flex}>Bin</AppText>
            <CaretRightIcon size={16} color={colors.muted} />
          </Pressable>
          <View style={styles.divider} />
          <View style={styles.row}>
            <AppText style={styles.flex}>Access</AppText>
            {demo ? (
              <AppText color={colors.muted}>Sample photos</AppText>
            ) : permission === "granted" ? (
              <AppText color={colors.success}>Allowed</AppText>
            ) : (
              <Pressable testID="settings-open-settings" onPress={() => Linking.openSettings()} hitSlop={8} style={styles.link}>
                <AppText variant="label" color={colors.coral}>
                  Open settings
                </AppText>
              </Pressable>
            )}
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <AppText style={styles.flex}>Smart collections</AppText>
            <AppText color={colors.muted}>{onDeviceSortingAvailable ? "On" : demo ? "Sample" : "Basic"}</AppText>
          </View>
        </Section>

        <AppText variant="caption" color={colors.muted} style={styles.about}>
          Sift works offline. Your photos stay on your phone unless you use Search web.
        </AppText>
      </KeyboardAwareScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.lg }]}>
        <Button testID="settings-save-button" label="Save" disabled={!dirty} onPress={save} />
      </View>

      <Sheet visible={laterOpen} onClose={() => setLaterOpen(false)} testID="settings-later-sheet">
        <AppText variant="heading">When you tap Later</AppText>
        <View>
          {LATER_CHOICES.map((o) => {
            const on = o.days === laterDays;
            return (
              <Pressable
                key={String(o.days)}
                testID={`settings-later-option-${o.days ?? "ask"}`}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  haptic.light();
                  setLaterDays(o.days);
                  setLaterOpen(false);
                }}
                style={styles.option}
              >
                <AppText style={styles.flex} color={on ? colors.coral : colors.onSurface}>
                  {o.label}
                </AppText>
                {on && <CheckIcon size={18} weight="bold" color={colors.coral} />}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  content: { paddingHorizontal: space.lg, gap: space.xl, paddingTop: space.sm },
  section: { gap: space.sm },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.md, padding: space.lg, gap: space.md },
  chips: { flexDirection: "row", gap: space.sm },
  row: { flexDirection: "row", alignItems: "center", minHeight: 44, gap: space.sm },
  link: { minHeight: 44, justifyContent: "center" },
  flex: { flex: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  about: { textAlign: "center" },
  dropdown: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
  },
  option: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: space.sm },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, paddingTop: space.md, backgroundColor: colors.surface },
});
