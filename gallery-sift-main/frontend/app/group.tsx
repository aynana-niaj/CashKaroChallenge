import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { BackHandler, FlatList, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/src/components/AppText";
import { Button } from "@/src/components/Button";
import { Chip } from "@/src/components/Chips";
import { ArrowLeftIcon, CheckIcon, SparkleIcon } from "@/src/components/icons";
import { LaterSheet } from "@/src/components/review/LaterSheet";
import { ReviewActions } from "@/src/components/review/ReviewActions";
import { ShortlistSheet } from "@/src/components/review/ShortlistSheet";
import { Sheet } from "@/src/components/Sheet";
import { haptic } from "@/src/haptics";
import { shortlistSimilar } from "@/src/media/shortlist";
import { MediaItem } from "@/src/media/types";
import { Choice, isReviewed, useSift } from "@/src/store/sift";
import { colors, radius, space } from "@/src/theme";

type Mark = "keep" | "delete";
type Tab = "all" | Mark;

/** Sort a set of similar photos together: slide through, mark each Keep or Delete, then Done. */
export default function GroupReview() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { gid, slot } = useLocalSearchParams<{ gid: string; slot?: string }>();
  const { groupMembers, byId, decisions, decideMany, profile, updateProfile } = useSift();

  const members = useMemo(
    () => (groupMembers.get(gid) ?? []).map((id) => byId.get(id)).filter(Boolean) as MediaItem[],
    [groupMembers, gid, byId],
  );
  const initial = useMemo(() => {
    const m: Record<string, Mark> = {};
    members.forEach((i) => {
      const d = decisions[i.id];
      if (d?.status === "kept") m[i.id] = "keep";
      if (d?.status === "binned") m[i.id] = "delete";
    });
    return m;
  }, [members]); // eslint-disable-line react-hooks/exhaustive-deps

  const [marks, setMarks] = useState<Record<string, Mark>>(initial);
  const [tab, setTab] = useState<Tab>("all");
  const [index, setIndex] = useState(0);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [laterOpen, setLaterOpen] = useState(false);
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [zoom, setZoom] = useState<MediaItem | null>(null);
  const [pageHeight, setPageHeight] = useState(0);
  const pagerRef = useRef<FlatList<MediaItem>>(null);
  const canShortlist = members.length >= 3;
  const manual = members.some((i) => marks[i.id]);

  const list = tab === "all" ? members : members.filter((i) => marks[i.id] === tab);
  const item = list[Math.min(index, list.length - 1)];
  const count = (m: Mark) => members.filter((i) => marks[i.id] === m).length;
  const changed = members.some((i) => marks[i.id] !== initial[i.id]);
  const undecided = members.filter((i) => !marks[i.id] && !isReviewed(decisions[i.id]));

  const goTo = (i: number) => {
    setIndex(i);
    pagerRef.current?.scrollToIndex({ index: i, animated: true });
  };

  const mark = (m: Mark) => {
    if (!item) return;
    haptic.light();
    const next = { ...marks };
    if (next[item.id] === m) delete next[item.id];
    else next[item.id] = m;
    setMarks(next);
    if (tab === "all" && next[item.id]) {
      const after = members.findIndex((x, k) => k > index && !next[x.id]);
      if (after >= 0) goTo(after);
    }
  };

  const goBack = useCallback(() => {
    if (changed) setDiscardOpen(true);
    else router.back();
  }, [changed]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        goBack();
        return true;
      });
      return () => sub.remove();
    }, [goBack]),
  );

  const apply = (laterDays?: number) => {
    const choices: Record<string, Choice> = {};
    members.forEach((i) => {
      const m = marks[i.id];
      if (m && m !== initial[i.id]) choices[i.id] = m;
      else if (!m && laterDays && !isReviewed(decisions[i.id])) choices[i.id] = "later";
    });
    haptic.success();
    const { finishedBatch } = decideMany(slot ?? null, choices, laterDays);
    if (finishedBatch && slot) router.replace({ pathname: "/done", params: { daily: "1" } });
    else router.back();
  };

  const onDone = () => {
    if (undecided.length === 0) return apply();
    if (profile.laterDays) return apply(profile.laterDays);
    setLaterOpen(true);
  };

  const applyShortlist = (keepRange: Parameters<typeof shortlistSimilar>[1], criteria: Parameters<typeof shortlistSimilar>[2]) => {
    const result = shortlistSimilar(members, keepRange, criteria);
    const next: Record<string, Mark> = {};
    result.keep.forEach((id) => {
      next[id] = "keep";
    });
    result.remove.forEach((id) => {
      next[id] = "delete";
    });
    haptic.success();
    setMarks(next);
    setShortlistOpen(false);
    setTab("all");
    setIndex(0);
    pagerRef.current?.scrollToIndex({ index: 0, animated: false });
  };

  if (!item && tab === "all") {
    return (
      <View style={[styles.root, styles.center]}>
        <Button testID="group-close-empty" label="Close" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={styles.root} testID="group-screen">
      <View style={[styles.header, { paddingTop: insets.top + space.lg }]}>
        <Pressable testID="group-back-button" accessibilityLabel="Back" onPress={goBack} style={styles.iconBtn}>
          <ArrowLeftIcon size={22} color={colors.onSurface} />
        </Pressable>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={styles.flex}>
          {(
            [
              ["all", `All (${members.length})`],
              ["delete", `Delete (${count("delete")})`],
              ["keep", `Keep (${count("keep")})`],
            ] as [Tab, string][]
          ).map(([t, label]) => (
            <Chip
              key={t}
              testID={`group-tab-${t}`}
              label={label}
              selected={tab === t}
              onPress={() => {
                setTab(t);
                setIndex(0);
              }}
            />
          ))}
        </ScrollView>
        <Pressable testID="group-done-button" onPress={onDone} style={styles.done}>
          <CheckIcon size={16} weight="bold" color={colors.onSurface} />
          <AppText variant="label">Done</AppText>
        </Pressable>
      </View>

      <View style={styles.flex} onLayout={(e) => setPageHeight(e.nativeEvent.layout.height)}>
        {list.length === 0 ? (
          <View style={[styles.flex, styles.center]}>
            <AppText color={colors.muted}>Nothing marked yet.</AppText>
          </View>
        ) : (
          <FlatList
            key={tab}
            ref={pagerRef}
            data={list}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(i) => i.id}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item: it }) => {
              const m = marks[it.id];
              return (
                <View style={[styles.page, { width, height: pageHeight }]}>
                  <Pressable testID="group-photo" style={styles.photoTap} onPress={() => setZoom(it)}>
                    <Image source={{ uri: it.uri }} style={styles.photo} contentFit="cover" transition={150} />
                    {m === "keep" && (
                      <View style={[styles.mark, styles.markKeep]} testID="group-photo-keep">
                        <CheckIcon size={16} weight="bold" color={colors.onSurface} />
                      </View>
                    )}
                  </Pressable>
                </View>
              );
            }}
          />
        )}
        {canShortlist && list.length > 0 && (
          <View pointerEvents="box-none" style={styles.shortlist}>
            <Pressable testID="group-shortlist-button" onPress={() => setShortlistOpen(true)}>
              <LinearGradient
                colors={["#DD4E4B", "#5C20D6"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.shortlistFill}
              >
                <SparkleIcon size={14} weight="fill" color={colors.onBrandPrimary} />
                <AppText variant="label" color={colors.onBrandPrimary}>
                  Shortlist for me
                </AppText>
              </LinearGradient>
            </Pressable>
          </View>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip} style={styles.stripWrap}>
        {list.map((it, k) => {
          const m = marks[it.id];
          return (
            <Pressable key={it.id} testID={`group-thumb-${k}`} onPress={() => goTo(k)} style={styles.thumbWrap}>
              <View style={[styles.dot, m === "keep" && styles.dotKeep, m === "delete" && styles.dotDelete]} testID={m ? `group-thumb-${k}-${m}` : undefined} />
              <View style={[styles.thumb, k === index && styles.thumbOn]}>
                <Image source={{ uri: it.thumb }} style={StyleSheet.absoluteFill} contentFit="cover" />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + space.lg }}>
        <ReviewActions
          active={item ? (marks[item.id] ?? null) : null}
          onPress={(c) => c !== "later" && mark(c)}
          disabled={!item}
          middle={
            <AppText testID="group-counter" variant="label" style={styles.counter}>
              {list.length ? Math.min(index, list.length - 1) + 1 : 0}/{list.length}
            </AppText>
          }
        />
      </View>

      <Sheet visible={discardOpen} onClose={() => setDiscardOpen(false)} testID="group-discard-sheet">
        <AppText variant="heading">Discard your activity?</AppText>
        <AppText color={colors.muted}>This will discard your activity on this photo set. Do you want to proceed?</AppText>
        <View style={styles.sheetActions}>
          <Button testID="group-discard-cancel" variant="secondary" label="Cancel" onPress={() => setDiscardOpen(false)} style={styles.half} />
          <Button
            testID="group-discard-confirm"
            label="Yes, proceed"
            onPress={() => {
              setDiscardOpen(false);
              router.back();
            }}
            style={styles.half}
          />
        </View>
      </Sheet>

      <ShortlistSheet
        visible={shortlistOpen}
        groupSize={members.length}
        manual={manual}
        onClose={() => setShortlistOpen(false)}
        onShortlist={applyShortlist}
      />

      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable testID="group-zoom" style={styles.zoom} onPress={() => setZoom(null)}>
          {zoom && <Image source={{ uri: zoom.uri }} style={StyleSheet.absoluteFill} contentFit="contain" />}
        </Pressable>
      </Modal>

      <LaterSheet
        visible={laterOpen}
        count={undecided.length}
        onClose={() => setLaterOpen(false)}
        onPick={(days, remember) => {
          setLaterOpen(false);
          if (remember) updateProfile({ laterDays: days });
          apply(days);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  center: { alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.xs, paddingBottom: space.sm },
  iconBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  tabs: { gap: space.sm, alignItems: "center", paddingRight: space.sm },
  done: { flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: 48, paddingHorizontal: space.md },
  page: { paddingHorizontal: space.lg },
  photoTap: { flex: 1 },
  photo: { flex: 1, borderRadius: 2, overflow: "hidden" },
  mark: {
    position: "absolute",
    top: space.md,
    right: space.md,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  markKeep: { backgroundColor: colors.keepEnd },
  shortlist: {
    position: "absolute",
    top: space.md,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 2,
  },
  shortlistFill: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    height: 32,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  zoom: { flex: 1, backgroundColor: colors.canvas },
  stripWrap: { flexGrow: 0, marginTop: space.md },
  strip: { gap: space.xs, paddingHorizontal: space.lg, paddingBottom: space.md },
  thumbWrap: { alignItems: "center", gap: space.xs },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotKeep: { backgroundColor: colors.keepEnd },
  dotDelete: { backgroundColor: colors.deleteEnd },
  thumb: { width: 44, height: 56, borderRadius: radius.sm, overflow: "hidden", backgroundColor: colors.surfaceTertiary, borderWidth: 2, borderColor: colors.transparent },
  thumbOn: { borderColor: colors.onSurface },
  counter: { minWidth: 56, textAlign: "center" },
  sheetActions: { flexDirection: "row", gap: space.md },
  half: { flex: 1, flexBasis: 0 },
});
