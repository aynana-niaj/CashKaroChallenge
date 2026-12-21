import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/src/components/AppText";
import { Button } from "@/src/components/Button";
import { ChipRow } from "@/src/components/Chips";
import { EmptyState } from "@/src/components/EmptyState";
import { MediaThumb } from "@/src/components/MediaThumb";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { useGridSize } from "@/src/components/useGridSize";
import { labelFor } from "@/src/media/catalog";
import { MediaItem, ReviewFilter } from "@/src/media/types";
import { useMatchesFilter, useSnoozed } from "@/src/store/selectors";
import { useSift } from "@/src/store/sift";
import { colors, space } from "@/src/theme";

const FILTERS: { value: ReviewFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "todo", label: "To review" },
  { value: "reviewed", label: "Reviewed" },
];

const GAP = 4;

export default function Collection() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ key: string; filter?: ReviewFilter }>();
  const key = params.key;
  const { items, tagsFor, decisions, setViewerIds, startSorting, groupOf, groupMembers } = useSift();
  const matches = useMatchesFilter();
  const snoozed = useSnoozed();
  const [filter, setFilter] = useState<ReviewFilter>(params.filter ?? "all");
  const size = useGridSize(3, GAP, space.lg);
  const isLater = key === "later";

  const all = useMemo<MediaItem[]>(() => {
    if (isLater) return snoozed;
    if (key.startsWith("tag-")) return items.filter((i) => tagsFor(i).includes(key.slice(4) as never));
    return items.filter((i) => i.source === key.slice(7));
  }, [items, tagsFor, key, isLater, snoozed]);

  const shown = useMemo(() => (isLater ? all : all.filter((i) => matches(i, filter))), [all, matches, filter, isLater]);
  // One tile per similar-photo group (cover + count), single items as they are.
  const tiles = useMemo(() => {
    const seen = new Map<string, { item: MediaItem; gid?: string; count: number }>();
    const out: { item: MediaItem; gid?: string; count: number }[] = [];
    for (const i of shown) {
      const g = groupOf.get(i.id);
      if (!g) out.push({ item: i, count: 1 });
      else if (seen.has(g)) seen.get(g)!.count++;
      else {
        const t = { item: i, gid: g, count: 1 };
        seen.set(g, t);
        out.push(t);
      }
    }
    return out.map((t) => (t.gid && t.count < 2 ? { ...t, gid: undefined } : t));
  }, [shown, groupOf]);
  const todo = useMemo(() => all.filter((i) => matches(i, "todo")).map((i) => i.id), [all, matches]);
  const title = isLater ? "Saved for later" : labelFor(key.replace(/^(tag|source)-/, ""));

  const sortThese = () => {
    if (startSorting(todo, title)) router.push("/review");
  };

  return (
    <View style={styles.root}>
      <ScreenHeader title={title} subtitle={`${shown.length} ${shown.length === 1 ? "item" : "items"}`} />
      {!isLater && <ChipRow options={FILTERS} value={filter} onChange={setFilter} testIDPrefix="collection-filter" />}
      <FlatList
        showsVerticalScrollIndicator={false}
        testID="collection-grid"
        data={tiles}
        keyExtractor={(t) => t.item.id}
        numColumns={3}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={[
          styles.grid,
          tiles.length === 0 && styles.emptyGrow,
          { paddingBottom: insets.bottom + (todo.length > 0 && !isLater ? 96 : space.lg) },
        ]}
        initialNumToRender={24}
        windowSize={7}
        removeClippedSubviews
        renderItem={({ item: t, index }) => (
          <MediaThumb
            testID={`collection-item-${index}`}
            item={t.item}
            size={size}
            decision={decisions[t.item.id]}
            groupCount={t.gid ? (groupMembers.get(t.gid)?.length ?? t.count) : undefined}
            onPress={() => {
              if (t.gid) return router.push({ pathname: "/group", params: { gid: t.gid } });
              const singles = tiles.filter((x) => !x.gid).map((x) => x.item.id);
              setViewerIds(singles);
              router.push({ pathname: "/viewer", params: { index: String(singles.indexOf(t.item.id)) } });
            }}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            testID="collection-empty"
            title={filter === "todo" ? "All sorted here" : "Nothing here"}
            body={filter === "todo" ? "Every item in this album has a decision." : undefined}
          />
        }
      />
      {todo.length > 0 && !isLater && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space.lg }]}>
          <Button testID="collection-sort-button" label="Sort from here" onPress={sortThese} />
          <AppText variant="caption" color={colors.muted} style={styles.center}>
            {todo.length} left to review
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  grid: { paddingHorizontal: space.lg, gap: GAP, paddingTop: space.xs },
  emptyGrow: { flexGrow: 1, justifyContent: "center" },
  gridRow: { gap: GAP },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    gap: space.xs,
    backgroundColor: colors.glass,
  },
  center: { textAlign: "center" },
});
