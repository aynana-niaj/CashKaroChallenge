import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { canOpenInGallery, getDetails, MediaDetails, openInGallery, searchWeb } from "@/src/media/actions";
import { MediaItem } from "@/src/media/types";
import { useSift } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

import { AppText } from "./AppText";
import { Button } from "./Button";
import { InfoIcon, MagnifyingGlassIcon, SparkleIcon, XIcon } from "./icons";
import { MediaView } from "./MediaView";

type Panel = "consent" | "info" | null;

function BarButton({ label, icon, onPress, testID }: { label: string; icon: React.ReactNode; onPress: () => void; testID: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.barBtn, pressed && styles.pressed]}>
      {icon}
      <AppText variant="caption">{label}</AppText>
    </Pressable>
  );
}

function Row({ label, value, testID }: { label: string; value: string; testID: string }) {
  return (
    <View style={styles.row}>
      <AppText color={colors.muted} style={styles.rowLabel}>
        {label}
      </AppText>
      <AppText testID={testID} style={styles.rowValue} numberOfLines={2}>
        {value}
      </AppText>
    </View>
  );
}

/** Full-screen preview. Tap a photo (or the close button) to go back. */
export function FullscreenPreview({ item, onClose }: { item: MediaItem | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { profile, updateProfile } = useSift();
  const [panel, setPanel] = useState<Panel>(null);
  const [details, setDetails] = useState<MediaDetails | null>(null);

  const close = () => {
    setPanel(null);
    onClose();
  };

  const onSearch = () => {
    if (!item) return;
    if (profile.lensConsent) searchWeb(item);
    else setPanel("consent");
  };

  const onInfo = async () => {
    if (!item) return;
    setDetails(null);
    setPanel("info");
    setDetails(await getDetails(item));
  };

  return (
    <Modal visible={!!item} transparent animationType="fade" statusBarTranslucent onRequestClose={() => (panel ? setPanel(null) : close())}>
      {item && (
        <Animated.View entering={FadeIn.duration(180)} style={styles.root} testID="fullscreen-preview">
          {item.kind === "video" ? (
            <MediaView item={item} />
          ) : (
            <Pressable testID="fullscreen-tap-close" style={StyleSheet.absoluteFill} onPress={close}>
              <MediaView item={item} />
            </Pressable>
          )}
          <View style={[styles.close, { top: insets.top + space.lg }]}>
            <Pressable testID="fullscreen-close-button" accessibilityLabel="Close" onPress={close} hitSlop={8} style={styles.closeBtn}>
              <XIcon size={20} color={colors.onSurface} />
            </Pressable>
          </View>

          <View style={[styles.bar, { paddingBottom: insets.bottom + space.lg }]} testID="fullscreen-actions">
            <BarButton testID="fullscreen-ask-ai" label="Ask AI" icon={<SparkleIcon size={22} color={colors.onSurface} />} onPress={() => {}} />
            <BarButton testID="fullscreen-search-web" label="Search web" icon={<MagnifyingGlassIcon size={22} color={colors.onSurface} />} onPress={onSearch} />
            <BarButton testID="fullscreen-info" label="Info" icon={<InfoIcon size={22} color={colors.onSurface} />} onPress={onInfo} />
          </View>

          {panel && (
            <Pressable testID="fullscreen-panel-backdrop" style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={() => setPanel(null)} />
          )}
          {panel === "consent" && (
            <Animated.View entering={SlideInDown.springify().damping(20)} style={[styles.panel, { paddingBottom: insets.bottom + space.lg }]} testID="lens-consent">
              <AppText variant="heading">Search with Google Lens?</AppText>
              <AppText color={colors.muted}>This photo will be sent to Google to find similar images and info.</AppText>
              <View style={styles.actions}>
                <Button testID="lens-consent-cancel" variant="secondary" label="Cancel" onPress={() => setPanel(null)} style={styles.flex} />
                <Button
                  testID="lens-consent-continue"
                  label="Continue"
                  onPress={() => {
                    updateProfile({ lensConsent: true });
                    setPanel(null);
                    searchWeb(item);
                  }}
                  style={styles.flex}
                />
              </View>
            </Animated.View>
          )}
          {panel === "info" && (
            <Animated.View entering={SlideInDown.springify().damping(20)} style={[styles.panel, { paddingBottom: insets.bottom + space.lg }]} testID="media-info">
              <AppText variant="heading">Details</AppText>
              {details ? (
                <View style={styles.rows}>
                  <Row testID="info-filename" label="Name" value={details.filename} />
                  <Row testID="info-date" label="Taken" value={details.date} />
                  <Row testID="info-album" label="Album" value={details.album} />
                  <Row testID="info-size" label="Size" value={details.size} />
                  <Row testID="info-dimensions" label="Dimensions" value={details.dimensions} />
                  {details.length && <Row testID="info-length" label="Length" value={details.length} />}
                  <Row testID="info-type" label="Type" value={details.type} />
                </View>
              ) : (
                <AppText color={colors.muted}>Loading…</AppText>
              )}
              {canOpenInGallery && (
                <Button testID="info-open-gallery" label="Open in gallery" onPress={() => openInGallery(item)} />
              )}
            </Animated.View>
          )}
        </Animated.View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  close: { position: "absolute", right: space.lg },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.glass,
    alignItems: "center",
    justifyContent: "center",
  },
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    paddingTop: space.sm,
    paddingHorizontal: space.lg,
    backgroundColor: colors.scrimSoft,
  },
  barBtn: { flex: 1, minHeight: 56, alignItems: "center", justifyContent: "center", gap: space.xs },
  pressed: { opacity: 0.6 },
  backdrop: { backgroundColor: colors.scrim },
  panel: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    gap: space.lg,
    paddingTop: space.xl,
    paddingHorizontal: space.xl,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary,
  },
  actions: { flexDirection: "row", gap: space.md },
  flex: { flex: 1 },
  rows: { gap: space.md },
  row: { flexDirection: "row", gap: space.lg },
  rowLabel: { width: 96 },
  rowValue: { flex: 1 },
});
