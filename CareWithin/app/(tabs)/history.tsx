import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import HistoryDetailModal from "@/components/HistoryDetailModal";
import { patchHistoryItem } from "@/utils/api";
import { getHealthColor } from "@/utils/healthScore";
import {
  clearHistory,
  getHistory,
  setConsumed,
  type HistoryItem,
} from "@/utils/storage";

interface Group {
  label: string;
  items: HistoryItem[];
}

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function groupByDay(items: HistoryItem[]): Group[] {
  const today = startOfDay(Date.now());
  const yesterday = today - 86400000;
  const sevenDaysAgo = today - 7 * 86400000;

  const buckets: Record<string, HistoryItem[]> = {
    Today: [],
    Yesterday: [],
    "This Week": [],
    Older: [],
  };

  for (const item of items) {
    const t = item.timestamp ?? 0;
    const day = startOfDay(t);
    if (day === today) buckets.Today.push(item);
    else if (day === yesterday) buckets.Yesterday.push(item);
    else if (day > sevenDaysAgo) buckets["This Week"].push(item);
    else buckets.Older.push(item);
  }

  return (Object.keys(buckets) as (keyof typeof buckets)[])
    .filter((k) => buckets[k].length > 0)
    .map((k) => ({ label: k, items: buckets[k] }));
}

function formatTime(ts?: number): string {
  if (!ts) return "";
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [selected, setSelected] = useState<HistoryItem | null>(null);

  const reload = useCallback(async () => {
    const data = await getHistory();
    data.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
    setHistory(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const scanHistory = useMemo(
    () => history.filter((h) => h.origin !== "catalog"),
    [history],
  );

  const willEatPicks = useMemo(
    () =>
      history
        .filter((h) => h.origin === "catalog" && h.tag === "EAT")
        .sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
    [history],
  );

  const willNotEatPicks = useMemo(
    () =>
      history
        .filter((h) => h.origin === "catalog" && h.tag === "AVOID")
        .sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
    [history],
  );

  const groups = useMemo(() => groupByDay(scanHistory), [scanHistory]);

  // Weekly summary (barcode scans only)
  const summary = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86400000;
    const thisWeek = scanHistory.filter((h) => (h.timestamp ?? 0) >= weekAgo);
    return {
      total: thisWeek.length,
      consumed: thisWeek.filter((h) => h.consumed).length,
      flagged: thisWeek.filter((h) => (h.matchedAllergens?.length ?? 0) > 0)
        .length,
    };
  }, [scanHistory]);

  const onToggleConsumed = async (item: HistoryItem) => {
    if ((item.matchedAllergens?.length ?? 0) > 0 && !item.consumed) {
      Alert.alert(
        "Locked",
        `This product contains your allergen(s): ${item.matchedAllergens?.join(", ")}.`,
      );
      return;
    }
    const next = !item.consumed;
    const updated = await setConsumed(item.id, next);
    if (updated) {
      patchHistoryItem(item.id, { consumed: next }).catch(() => {});
      reload();
    }
  };

  const onClearAll = () => {
    Alert.alert("Clear all history?", "This cannot be undone on this device.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear",
        style: "destructive",
        onPress: async () => {
          await clearHistory();
          reload();
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingHorizontal: 18,
        paddingTop: insets.top + 16,
        paddingBottom: 130 + insets.bottom,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>YOUR JOURNAL</Text>
          <Text style={styles.title}>History</Text>
        </View>
        {scanHistory.length > 0 && (
          <Pressable
            onPress={onClearAll}
            style={({ pressed }) => [
              styles.clearBtn,
              pressed && { opacity: 0.6 },
            ]}
          >
            <Ionicons name="trash-outline" size={14} color="#c0392b" />
            <Text style={styles.clearBtnText}>Clear all</Text>
          </Pressable>
        )}
      </View>

      {/* Will eat / Will not eat (from Home food search) */}
      {(willEatPicks.length > 0 || willNotEatPicks.length > 0) && (
        <View style={styles.picksSection}>
          <Text style={styles.picksEyebrow}>FROM SEARCH</Text>
          <Text style={styles.picksTitle}>Your edible lists</Text>
          <Text style={styles.picksHint}>
            Add foods from the Home search bar — they land here as &quot;Will
            eat&quot; or &quot;Will not eat&quot;.
          </Text>

          {willEatPicks.length > 0 && (
            <View style={styles.pickColumn}>
              <View style={styles.pickColumnHeader}>
                <Ionicons name="happy-outline" size={16} color="#0f9d8a" />
                <Text style={styles.pickColumnTitle}>Will eat</Text>
                <View style={styles.pickCount}>
                  <Text style={styles.pickCountText}>{willEatPicks.length}</Text>
                </View>
              </View>
              {willEatPicks.map((item) => (
                <PickRow
                  key={item.id}
                  item={item}
                  onPress={() => setSelected(item)}
                />
              ))}
            </View>
          )}

          {willNotEatPicks.length > 0 && (
            <View style={[styles.pickColumn, { marginTop: 14 }]}>
              <View style={styles.pickColumnHeader}>
                <Ionicons name="sad-outline" size={16} color="#c0392b" />
                <Text style={[styles.pickColumnTitle, { color: "#c0392b" }]}>
                  Will not eat
                </Text>
                <View style={[styles.pickCount, { backgroundColor: "#fde4e1" }]}>
                  <Text style={[styles.pickCountText, { color: "#c0392b" }]}>
                    {willNotEatPicks.length}
                  </Text>
                </View>
              </View>
              {willNotEatPicks.map((item) => (
                <PickRow
                  key={item.id}
                  item={item}
                  onPress={() => setSelected(item)}
                />
              ))}
            </View>
          )}
        </View>
      )}

      {/* Summary card */}
      {scanHistory.length > 0 && (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>THIS WEEK</Text>
          <View style={styles.summaryRow}>
            <SummaryStat
              icon="scan"
              value={summary.total}
              label="scans"
              color="#0f9d8a"
            />
            <View style={styles.summaryDivider} />
            <SummaryStat
              icon="checkmark-circle"
              value={summary.consumed}
              label="consumed"
              color="#3a86ff"
            />
            <View style={styles.summaryDivider} />
            <SummaryStat
              icon="warning"
              value={summary.flagged}
              label="flagged"
              color="#e67e22"
            />
          </View>
        </View>
      )}

      {/* Empty state */}
      {history.length === 0 && (
        <View style={styles.empty}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="book-outline" size={48} color="#0f9d8a" />
          </View>
          <Text style={styles.emptyTitle}>Your journal is empty</Text>
          <Text style={styles.emptyText}>
            Scan your first product and it&apos;ll show up here, grouped by day.
          </Text>
        </View>
      )}

      {/* Grouped timeline */}
      {groups.map((group) => (
        <View key={group.label} style={styles.group}>
          <View style={styles.groupHeader}>
            <View style={styles.groupDot} />
            <Text style={styles.groupLabel}>{group.label}</Text>
            <View style={styles.groupCountPill}>
              <Text style={styles.groupCountText}>{group.items.length}</Text>
            </View>
          </View>

          {group.items.map((item) => {
            const flagged = (item.matchedAllergens?.length ?? 0) > 0;
            const accent = getHealthColor(item.score);
            return (
              <View key={item.id + item.timestamp} style={styles.timelineRow}>
                {/* Timeline rail */}
                <View style={styles.rail}>
                  <View style={[styles.railDot, { backgroundColor: accent }]} />
                  <View style={styles.railLine} />
                </View>

                {/* Card (tap to view full details) */}
                <Pressable
                  onPress={() => setSelected(item)}
                  style={({ pressed }) => [
                    styles.card,
                    flagged && styles.cardFlagged,
                    pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] },
                  ]}
                >
                  {/* Image */}
                  <View style={styles.thumbWrap}>
                    {item.image ? (
                      <Image
                        source={{ uri: item.image }}
                        style={styles.thumb}
                        contentFit="cover"
                        transition={200}
                      />
                    ) : (
                      <View style={[styles.thumb, styles.thumbFallback]}>
                        <Ionicons name="fast-food" size={20} color="#aaa" />
                      </View>
                    )}
                    <View
                      style={[styles.scoreBadge, { backgroundColor: accent }]}
                    >
                      <Text style={styles.scoreBadgeText}>{item.score}</Text>
                    </View>
                  </View>

                  {/* Body */}
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.cardTopRow}>
                      <Text style={styles.cardName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.cardTime}>
                        {formatTime(item.timestamp)}
                      </Text>
                    </View>

                    <View style={styles.tagsRow}>
                      <View
                        style={[
                          styles.tagPill,
                          { backgroundColor: accent + "20" },
                        ]}
                      >
                        <Text style={[styles.tagPillText, { color: accent }]}>
                          {item.tag}
                        </Text>
                      </View>
                      {item.consumed && (
                        <View style={styles.consumedPill}>
                          <Ionicons
                            name="checkmark-circle"
                            size={11}
                            color="#3a86ff"
                          />
                          <Text style={styles.consumedPillText}>Consumed</Text>
                        </View>
                      )}
                      {flagged && (
                        <View style={styles.allergenPill}>
                          <Ionicons name="warning" size={10} color="#c0392b" />
                          <Text style={styles.allergenPillText}>
                            {item.matchedAllergens?.[0]}
                            {(item.matchedAllergens?.length ?? 0) > 1 &&
                              ` +${(item.matchedAllergens?.length ?? 1) - 1}`}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Action */}
                    <Pressable
                      onPress={() => onToggleConsumed(item)}
                      style={({ pressed }) => [
                        styles.actionBtn,
                        item.consumed && styles.actionBtnActive,
                        flagged && !item.consumed && styles.actionBtnLocked,
                        pressed && { opacity: 0.75 },
                      ]}
                    >
                      <Ionicons
                        name={
                          item.consumed
                            ? "checkmark-circle"
                            : flagged
                              ? "lock-closed"
                              : "restaurant-outline"
                        }
                        size={13}
                        color={
                          item.consumed
                            ? "#fff"
                            : flagged
                              ? "#999"
                              : "#3a86ff"
                        }
                      />
                      <Text
                        style={[
                          styles.actionBtnText,
                          item.consumed && { color: "#fff" },
                          flagged && !item.consumed && { color: "#999" },
                        ]}
                      >
                        {item.consumed
                          ? "Consumed"
                          : flagged
                            ? "Locked"
                            : "Mark Consumed"}
                      </Text>
                    </Pressable>
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
      ))}

      <HistoryDetailModal
        item={selected}
        visible={selected !== null}
        onClose={() => setSelected(null)}
      />
    </ScrollView>
  );
}

function PickRow({
  item,
  onPress,
}: {
  item: HistoryItem;
  onPress: () => void;
}) {
  const accent = getHealthColor(item.score);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.pickRow,
        pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] },
      ]}
    >
      <View style={[styles.pickDot, { backgroundColor: accent }]} />
      <View style={{ flex: 1 }}>
        <Text style={styles.pickRowName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.pickRowMeta}>
          {item.catalogMeta?.source === "healthy" ? "Whole food" : "Packaged"} ·
          Score {item.score}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#bbb" />
    </Pressable>
  );
}

function SummaryStat({
  icon,
  value,
  label,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: number;
  label: string;
  color: string;
}) {
  return (
    <View style={styles.summaryStat}>
      <View style={[styles.summaryIcon, { backgroundColor: color + "1a" }]}>
        <Ionicons name={icon} size={14} color={color} />
      </View>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f7f6",
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  eyebrow: {
    fontSize: 10.5,
    color: "#0f9d8a",
    fontWeight: "800",
    letterSpacing: 1.6,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#0f1f1c",
    letterSpacing: -0.4,
    marginTop: 2,
  },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "#fde4e1",
  },
  clearBtnText: {
    color: "#c0392b",
    fontSize: 11.5,
    fontWeight: "700",
  },

  picksSection: {
    marginTop: 18,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  picksEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    color: "#0f9d8a",
    letterSpacing: 1.4,
  },
  picksTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0f1f1c",
    marginTop: 4,
  },
  picksHint: {
    fontSize: 12,
    color: "#888",
    marginTop: 6,
    lineHeight: 17,
  },
  pickColumn: {},
  pickColumnHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  pickColumnTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
    color: "#0f1f1c",
  },
  pickCount: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: "#e7f5f2",
  },
  pickCountText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#0f9d8a",
  },
  pickRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f3f2",
  },
  pickDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  pickRowName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  pickRowMeta: {
    fontSize: 11,
    color: "#999",
    marginTop: 2,
  },

  summaryCard: {
    backgroundColor: "#fff",
    marginTop: 16,
    borderRadius: 18,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#888",
    letterSpacing: 1.4,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },
  summaryStat: {
    flex: 1,
    alignItems: "center",
  },
  summaryIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1a1a1a",
  },
  summaryStatLabel: {
    fontSize: 10,
    color: "#888",
    marginTop: 1,
    fontWeight: "500",
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  summaryDivider: {
    width: 1,
    height: 32,
    backgroundColor: "#eee",
  },

  empty: {
    alignItems: "center",
    marginTop: 80,
    padding: 20,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#e7f5f2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  emptyText: {
    fontSize: 13,
    color: "#888",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 19,
  },

  group: {
    marginTop: 24,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  groupDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#0f9d8a",
    marginRight: 8,
  },
  groupLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0f1f1c",
    letterSpacing: 1.1,
    textTransform: "uppercase",
  },
  groupCountPill: {
    marginLeft: 8,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: 10,
    backgroundColor: "#e7f5f2",
  },
  groupCountText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#0f9d8a",
  },

  timelineRow: {
    flexDirection: "row",
    marginTop: 4,
  },
  rail: {
    width: 18,
    alignItems: "center",
    paddingTop: 18,
  },
  railDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: "#fff",
    elevation: 1,
  },
  railLine: {
    flex: 1,
    width: 2,
    backgroundColor: "#e3e8e6",
    marginTop: 4,
  },

  card: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 14,
    marginBottom: 10,
    elevation: 1,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  cardFlagged: {
    borderWidth: 1,
    borderColor: "#f5b7b1",
  },
  thumbWrap: {
    width: 64,
    height: 64,
    position: "relative",
  },
  thumb: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
    backgroundColor: "#f0f3f2",
  },
  thumbFallback: {
    justifyContent: "center",
    alignItems: "center",
  },
  scoreBadge: {
    position: "absolute",
    bottom: -4,
    right: -4,
    minWidth: 22,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  scoreBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "800",
  },

  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  cardTime: {
    fontSize: 11,
    color: "#999",
    marginLeft: 6,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
    marginTop: 5,
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  tagPillText: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  consumedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: "#e8f0ff",
  },
  consumedPillText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#3a86ff",
  },
  allergenPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: "#fde4e1",
  },
  allergenPillText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#c0392b",
  },
  actionBtn: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "#eaf2ff",
    marginTop: 8,
  },
  actionBtnActive: {
    backgroundColor: "#3a86ff",
  },
  actionBtnLocked: {
    backgroundColor: "#eee",
  },
  actionBtnText: {
    fontSize: 11.5,
    color: "#3a86ff",
    fontWeight: "700",
  },
});
