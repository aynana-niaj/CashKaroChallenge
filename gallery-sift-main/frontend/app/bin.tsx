import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/src/components/AppText";
import { Button } from "@/src/components/Button";
import { EmptyState } from "@/src/components/EmptyState";
import { MediaThumb } from "@/src/components/MediaThumb";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Sheet } from "@/src/components/Sheet";
import { useGridSize } from "@/src/components/useGridSize";
import { haptic } from "@/src/haptics";
import { formatBytes } from "@/src/media/catalog";
import { useBinned } from "@/src/store/selectors";
import { useSift } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

const GAP = 4;
const EMPTY_ART =
  "https://images.pexels.com/photos/34169562/pexels-photo-34169562.jpeg?auto=compress&cs=tinysrgb&w=600";

export default function Bin() {
  const insets = useSafeAreaInsets();
  const { restore, emptyBin, demo } = useSift();
  const binned = useBinned();
  const size = useGridSize(3, GAP);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<"restore" | "delete" | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const targets = useMemo(
    () => (selected.size > 0 ? binned.filter((i) => selected.has(i.id)) : binned),
    [selected, binned],
  );
  const bytes = targets.reduce((s, i) => s + i.bytes, 0);
  const allSelected = selected.size > 0 && selected.size === binned.length;

  const toggle = (id: string) => {
    haptic.light();
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const doDelete = async () => {
    setWorking(true);
    setError(null);
    const ok = await emptyBin(targets.map((i) => i.id));
    setWorking(false);
    setConfirm(null);
    if (ok) {
      haptic.success();
      setSelected(new Set());
      if (targets.length === binned.length) router.back();
    } else setError("Nothing was deleted. Try again when you're ready.");
  };

  return (
    <View style={styles.root}>
      <ScreenHeader
        title="Bin"
        subtitle={binned.length ? `${binned.length} ${binned.length === 1 ? "item" : "items"} · ${formatBytes(binned.reduce((s, i) => s + i.bytes, 0))}` : undefined}
        right={
          binned.length > 0 ? (
            <Pressable
              testID="bin-select-all"
              onPress={() => setSelected(allSelected ? new Set() : new Set(binned.map((i) => i.id)))}
              hitSlop={8}
              style={styles.headerBtn}
            >
              <AppText variant="label" color={colors.coral}>
                {allSelected ? "Clear" : "Select all"}
              </AppText>
            </Pressable>
          ) : undefined
        }
      />
      {error && (
        <View style={styles.error} testID="bin-error">
          <AppText color={colors.onError}>{error}</AppText>
        </View>
      )}
      <FlatList
        showsVerticalScrollIndicator={false}
        testID="bin-grid"
        data={binned}
        keyExtractor={(i) => i.id}
        numColumns={3}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={[styles.grid, binned.length === 0 && styles.emptyGrow, { paddingBottom: insets.bottom + (binned.length ? 120 : space.lg) }]}
        renderItem={({ item, index }) => (
          <MediaThumb
            testID={`bin-item-${index}`}
            item={item}
            size={size}
            selected={selected.has(item.id)}
            onPress={() => toggle(item.id)}
          />
        )}
        ListEmptyComponent={<EmptyState testID="bin-empty" image={EMPTY_ART} title="Bin is empty" body="Light as mist." />}
      />

      {binned.length > 0 && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space.lg }]}>
          <Button
            testID="bin-restore-button"
            variant="secondary"
            label={selected.size ? `Restore ${selected.size}` : "Restore all"}
            onPress={() => setConfirm("restore")}
            style={styles.flex}
          />
          <Pressable testID="bin-delete-button" onPress={() => setConfirm("delete")} style={styles.delete}>
            <AppText variant="label" color={colors.onBrandPrimary}>
              {selected.size ? `Delete ${selected.size}` : "Delete all"}
            </AppText>
          </Pressable>
        </View>
      )}

      <Sheet visible={confirm === "restore"} onClose={() => setConfirm(null)} testID="bin-restore-sheet">
        <AppText variant="heading">
          Restore {targets.length} {targets.length === 1 ? "item" : "items"}?
        </AppText>
        <AppText color={colors.muted}>They&apos;ll go back to your gallery as kept.</AppText>
        <View style={styles.sheetActions}>
          <Button testID="bin-restore-cancel" variant="secondary" label="Cancel" onPress={() => setConfirm(null)} style={styles.flex} />
          <Button
            testID="bin-restore-confirm"
            label="Restore"
            onPress={() => {
              restore(targets.map((i) => i.id));
              setSelected(new Set());
              setConfirm(null);
            }}
            style={styles.flex}
          />
        </View>
      </Sheet>

      <Sheet visible={confirm === "delete"} onClose={() => !working && setConfirm(null)} testID="bin-confirm-sheet">
        <AppText variant="heading">
          Delete {targets.length} {targets.length === 1 ? "item" : "items"} for good?
        </AppText>
        <AppText color={colors.muted}>
          Frees about {formatBytes(bytes)}.{demo ? "" : " Android will ask you to confirm once."}
        </AppText>
        <View style={styles.sheetActions}>
          <Button testID="bin-confirm-cancel" variant="secondary" label="Cancel" onPress={() => setConfirm(null)} style={styles.flex} />
          <Pressable testID="bin-confirm-delete" disabled={working} onPress={doDelete} style={[styles.delete, styles.flex]}>
            <AppText variant="label" color={colors.onBrandPrimary}>
              {working ? "Deleting…" : "Delete"}
            </AppText>
          </Pressable>
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  headerBtn: { minHeight: 44, justifyContent: "center", paddingHorizontal: space.sm },
  grid: { paddingHorizontal: space.lg, gap: GAP, paddingTop: space.xs },
  emptyGrow: { flexGrow: 1, justifyContent: "center" },
  gridRow: { gap: GAP },
  error: { marginHorizontal: space.lg, marginBottom: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: colors.error },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    backgroundColor: colors.glass,
  },
  flex: { flex: 1, flexBasis: 0 },
  delete: {
    flex: 1,
    flexBasis: 0,
    paddingHorizontal: space.xl,
    borderWidth: 1,
    borderColor: colors.brandPrimary,
    minHeight: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetActions: { flexDirection: "row", gap: space.md },
});
