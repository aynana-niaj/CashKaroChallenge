import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/src/components/AppText";
import { ChipRow } from "@/src/components/Chips";
import { CollectionTile } from "@/src/components/CollectionTile";
import { EmptyState } from "@/src/components/EmptyState";
import { CaretRightIcon, ClockIcon, MagnifyingGlassIcon, TrashIcon, XIcon } from "@/src/components/icons";
import { MediaThumb } from "@/src/components/MediaThumb";
import { TextField } from "@/src/components/TextField";
import { useGridSize } from "@/src/components/useGridSize";
import { matchesSearch } from "@/src/media/search";
import { MediaItem, ReviewFilter } from "@/src/media/types";
import { usesNativeTabs } from "@/src/navigation";
import { Group, useBinned, useGroups, useMatchesFilter, useSnoozed } from "@/src/store/selectors";
import { useSift } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

const FILTERS: { value: ReviewFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "todo", label: "To review" },
  { value: "reviewed", label: "Reviewed" },
];

function ShortcutRow({ icon, label, count, onPress, testID }: { icon: React.ReactNode; label: string; count: number; onPress: () => void; testID: string }) {
  return (
    <Pressable testID={testID} onPress={onPress} style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}>
      {icon}
      <AppText style={styles.flex}>{label}</AppText>
      <AppText color={colors.muted}>{count}</AppText>
      <CaretRightIcon size={16} color={colors.muted} />
    </Pressable>
  );
}

export default function Library() {
  const insets = useSafeAreaInsets();
  const { loading, items, tagsFor, decisions, setViewerIds, groupOf } = useSift();
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [query, setQuery] = useState("");
  const { sources, categories } = useGroups(filter);
  const matches = useMatchesFilter();
  const binned = useBinned();
  const snoozed = useSnoozed();
  const tile = useGridSize(3);
  const photo = useGridSize(3, 4);
  const bottomChrome = usesNativeTabs ? insets.bottom : 0;

  const q = query.trim().toLowerCase();
  const match = (g: Group) => !q || g.label.toLowerCase().includes(q);
  const shownSources = useMemo(() => sources.filter(match), [sources, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownCategories = useMemo(() => (q ? categories.filter(match) : []), [categories, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const found = useMemo<MediaItem[]>(() => {
    if (!q) return [];
    return items.filter((i) => matches(i, filter) && matchesSearch(i, q, tagsFor(i)));
  }, [items, matches, filter, q, tagsFor]);

  const open = (key: string) => router.push({ pathname: "/collection/[key]", params: { key, filter } });
  const openFound = (item: MediaItem) => {
    const gid = groupOf.get(item.id);
    if (gid) return router.push({ pathname: "/group", params: { gid } });
    const ids = found.filter((i) => !groupOf.get(i.id)).map((i) => i.id);
    setViewerIds(ids);
    router.push({ pathname: "/viewer", params: { index: String(Math.max(0, ids.indexOf(item.id))) } });
  };

  const grid = (groups: Group[], prefix: string) => (
    <View style={styles.grid}>
      {groups.map((g, i) => (
        <CollectionTile
          key={g.key}
          testID={`${prefix}-${g.key}`}
          index={i}
          width={tile}
          title={g.label}
          showCount={prefix !== "library-collection"}
          count={g.items.length}
          cover={g.items[0]?.thumb}
          onPress={() => open(g.key)}
        />
      ))}
    </View>
  );

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + space.lg }]}>
        <TextField
          testID="library-search-input"
          shape="pill"
          containerStyle={styles.search}
          leading={<MagnifyingGlassIcon size={18} color={colors.muted} />}
          trailing={
            query.length > 0 ? (
              <Pressable testID="library-search-clear" onPress={() => setQuery("")} hitSlop={10}>
                <XIcon size={16} color={colors.muted} />
              </Pressable>
            ) : undefined
          }
          value={query}
          onChangeText={setQuery}
          placeholder="Search bills, pets, camera…"
          returnKeyType="search"
          autoCorrect={false}
        />
        <ChipRow options={FILTERS} value={filter} onChange={setFilter} testIDPrefix="library-filter" />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[
          styles.content,
          { paddingBottom: bottomChrome + space.lg },
          !loading &&
            (q ? found.length === 0 : shownSources.length === 0 && shownCategories.length === 0 && snoozed.length === 0 && binned.length === 0) &&
            styles.emptyGrow,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {!q && (snoozed.length > 0 || binned.length > 0) && (
          <View style={styles.shortcuts}>
            {snoozed.length > 0 && (
              <ShortcutRow
                testID="library-later-row"
                icon={<ClockIcon size={20} color={colors.onSurface} />}
                label="Saved for later"
                count={snoozed.length}
                onPress={() => router.push({ pathname: "/collection/[key]", params: { key: "later" } })}
              />
            )}
            {binned.length > 0 && (
              <ShortcutRow
                testID="library-bin-row"
                icon={<TrashIcon size={20} color={colors.coral} />}
                label="Bin"
                count={binned.length}
                onPress={() => router.push("/bin")}
              />
            )}
          </View>
        )}

        {q ? (
          found.length > 0 ? (
            <View style={styles.section}>
              <AppText variant="bodyMedium" testID="library-search-count">
                {found.length} {found.length === 1 ? "photo" : "photos"}
              </AppText>
              <View style={styles.photos}>
                {found.map((item, i) => (
                  <MediaThumb
                    key={item.id}
                    testID={`library-search-item-${i}`}
                    item={item}
                    size={photo}
                    decision={decisions[item.id]}
                    onPress={() => openFound(item)}
                  />
                ))}
              </View>
            </View>
          ) : (
            !loading && (
              <EmptyState testID="library-empty" title="No matches" body="Try another word, like bill or pets." />
            )
          )
        ) : (
          <>
            {shownCategories.length > 0 && (
              <View style={styles.section}>
                <AppText variant="bodyMedium">Collections</AppText>
                {grid(shownCategories, "library-collection")}
              </View>
            )}

            {shownSources.length > 0 ? (
              <View style={styles.section}>
                <AppText variant="bodyMedium">Albums</AppText>
                {grid(shownSources, "library-album")}
              </View>
            ) : (
              !loading && (
                <EmptyState
                  testID="library-empty"
                  title={filter === "todo" ? "Nothing left to review" : "Nothing here yet"}
                  body={filter === "reviewed" ? "Sorted items will show up here." : undefined}
                />
              )
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { backgroundColor: colors.surface, gap: space.xs },
  search: { marginHorizontal: space.lg },
  content: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xl },
  emptyGrow: { flexGrow: 1, justifyContent: "center" },
  shortcuts: { gap: space.sm },
  shortcut: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: 52,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
  },
  pressed: { opacity: 0.8 },
  flex: { flex: 1 },
  section: { gap: space.md },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, rowGap: space.lg },
  photos: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
});
