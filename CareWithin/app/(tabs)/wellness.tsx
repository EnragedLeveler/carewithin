import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import HistoryDetailModal from "@/components/HistoryDetailModal";
import {
  getHealthColor,
  getHealthLabel,
  HEALTH_GRADIENT,
  type HealthLabel,
} from "@/utils/healthScore";
import { getHistory, type HistoryItem } from "@/utils/storage";

const { width: SCREEN_W } = Dimensions.get("window");
const METER_W = SCREEN_W - 32 - 24; // screen padding 16 each side, card padding 12 each

// ---------- helpers ----------

interface WellnessStats {
  avg: number; // 0-10
  avgWeek: number; // last 7 days
  totalScans: number;
  totalConsumed: number;
  totalAvoided: number;
  eatCount: number;
  limitCount: number;
  avoidCount: number;
  best: HistoryItem | null;
  worst: HistoryItem | null;
  consumed: HistoryItem[];
  streakDays: number; // consecutive days with at least one EAT consumption
}

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function computeStats(history: HistoryItem[]): WellnessStats {
  const consumed = history.filter((h) => h.consumed === true);
  const avg =
    consumed.length === 0
      ? 0
      : consumed.reduce((s, h) => s + (h.score || 0), 0) / consumed.length;

  const weekAgo = Date.now() - 7 * 86400000;
  const consumedWeek = consumed.filter((h) => (h.consumedAt ?? h.timestamp) >= weekAgo);
  const avgWeek =
    consumedWeek.length === 0
      ? 0
      : consumedWeek.reduce((s, h) => s + (h.score || 0), 0) /
        consumedWeek.length;

  let best: HistoryItem | null = null;
  let worst: HistoryItem | null = null;
  for (const h of consumed) {
    if (!best || h.score > best.score) best = h;
    if (!worst || h.score < worst.score) worst = h;
  }

  // Streak: count consecutive days (ending today or yesterday) with at least
  // one EAT-tagged consumed product.
  const eatDays = new Set<number>();
  for (const h of consumed) {
    if (h.tag === "EAT") {
      eatDays.add(startOfDay(h.consumedAt ?? h.timestamp));
    }
  }
  let streak = 0;
  let cursor = startOfDay(Date.now());
  // Allow yesterday as a starting cursor too — be lenient on streak start.
  if (!eatDays.has(cursor)) cursor -= 86400000;
  while (eatDays.has(cursor)) {
    streak++;
    cursor -= 86400000;
  }

  return {
    avg,
    avgWeek,
    totalScans: history.length,
    totalConsumed: consumed.length,
    totalAvoided: history.filter((h) => h.tag === "AVOID").length,
    eatCount: consumed.filter((h) => h.tag === "EAT").length,
    limitCount: consumed.filter((h) => h.tag === "LIMIT").length,
    avoidCount: consumed.filter((h) => h.tag === "AVOID").length,
    best,
    worst,
    consumed,
    streakDays: streak,
  };
}

function gradeFromScore(score: number): {
  letter: string;
  label: HealthLabel;
} {
  if (score >= 9) return { letter: "A+", label: "HEALTHY" };
  if (score >= 8) return { letter: "A", label: "HEALTHY" };
  if (score >= 7) return { letter: "B", label: "HEALTHY" };
  if (score >= 6) return { letter: "C", label: "MODERATE" };
  if (score >= 5) return { letter: "C-", label: "MODERATE" };
  if (score >= 4) return { letter: "D", label: "AVOID" };
  if (score >= 2) return { letter: "E", label: "AVOID" };
  return { letter: "F", label: "AVOID" };
}

function trendVerdict(stats: WellnessStats): {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  color: string;
  text: string;
} {
  if (stats.totalConsumed === 0)
    return {
      icon: "rocket",
      color: "#7a8a86",
      text: "Mark some scans as consumed to start your wellness journey.",
    };
  const a = stats.avg;
  if (a >= 8)
    return {
      icon: "trophy",
      color: "#0f9d8a",
      text: "Outstanding choices — your eating pattern is genuinely healthy.",
    };
  if (a >= 6.5)
    return {
      icon: "trending-up",
      color: "#0f9d8a",
      text: "Solid pattern. Lean into more whole foods to push it higher.",
    };
  if (a >= 5)
    return {
      icon: "swap-horizontal",
      color: "#f39c12",
      text: "You're in the middle. Swap one ultra-processed item for a whole-food alternative this week.",
    };
  if (a >= 3)
    return {
      icon: "warning",
      color: "#e67e22",
      text: "Most of what you consume is processed. Try cooking 1 extra meal at home this week.",
    };
  return {
    icon: "alert-circle",
    color: "#c0392b",
    text: "Heavy reliance on junk food. Slow down on packaged snacks and add more fresh produce.",
  };
}

// ---------- screen ----------

export default function WellnessScreen() {
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [selected, setSelected] = useState<HistoryItem | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const data = await getHistory();
        if (active) setHistory(data);
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  const stats = useMemo(() => computeStats(history), [history]);
  const verdict = useMemo(() => trendVerdict(stats), [stats]);
  const grade = useMemo(() => gradeFromScore(stats.avg), [stats.avg]);
  const color = getHealthColor(Math.round(stats.avg) || 5);
  const label = stats.totalConsumed === 0 ? "—" : getHealthLabel(Math.round(stats.avg));

  // Animations
  const heroAnim = useRef(new Animated.Value(0)).current;
  const meterProgress = useRef(new Animated.Value(0)).current;
  const scoreCounter = useRef(new Animated.Value(0)).current;
  const [displayScore, setDisplayScore] = useState(0);
  const sectionAnims = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  useEffect(() => {
    heroAnim.setValue(0);
    meterProgress.setValue(0);
    scoreCounter.setValue(0);
    sectionAnims.forEach((v) => v.setValue(0));

    const heroEntry = Animated.timing(heroAnim, {
      toValue: 1,
      duration: 540,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const meter = Animated.timing(meterProgress, {
      toValue: stats.avg / 10,
      duration: 1200,
      delay: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    const counter = Animated.timing(scoreCounter, {
      toValue: stats.avg,
      duration: 1200,
      delay: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    const sub = scoreCounter.addListener(({ value }) =>
      setDisplayScore(value),
    );
    const stagger = sectionAnims.map((v, i) =>
      Animated.timing(v, {
        toValue: 1,
        duration: 480,
        delay: 240 + i * 90,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    );

    Animated.parallel([heroEntry, meter, counter, ...stagger]).start();
    return () => scoreCounter.removeListener(sub);
  }, [stats.avg, heroAnim, meterProgress, scoreCounter, sectionAnims]);

  const popStyle = (i: number) => ({
    opacity: sectionAnims[i],
    transform: [
      {
        translateY: sectionAnims[i].interpolate({
          inputRange: [0, 1],
          outputRange: [18, 0],
        }),
      },
    ],
  });

  const fillWidth = meterProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, METER_W],
  });
  const knobLeft = meterProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, METER_W - 18],
    extrapolate: "clamp",
  });

  const total =
    stats.eatCount + stats.limitCount + stats.avoidCount || 1;

  return (
    <ScrollView
      style={styles.root}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: insets.top + 8,
        paddingBottom: 130 + insets.bottom,
      }}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>YOUR WELLNESS</Text>
          <Text style={styles.title}>Health Pulse</Text>
        </View>
        <View style={[styles.gradeChip, { backgroundColor: color }]}>
          <Text style={styles.gradeChipText}>{grade.letter}</Text>
        </View>
      </View>

      {/* Hero card */}
      <Animated.View
        style={[
          styles.heroCard,
          {
            opacity: heroAnim,
            transform: [
              {
                translateY: heroAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [16, 0],
                }),
              },
            ],
          },
        ]}
      >
        <LinearGradient
          colors={["#0f9d8a", "#0a7d6c"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Decorative blob */}
        <View style={styles.heroBlob} pointerEvents="none" />
        <View style={styles.heroBlob2} pointerEvents="none" />

        <Text style={styles.heroKicker}>AVERAGE HEALTH SCORE</Text>

        <View style={styles.heroScoreRow}>
          <Text style={styles.heroScore}>
            {stats.totalConsumed === 0 ? "—" : displayScore.toFixed(1)}
          </Text>
          {stats.totalConsumed > 0 && (
            <Text style={styles.heroScoreSlash}>/10</Text>
          )}
        </View>

        <Text style={styles.heroLabel}>
          {label}{" "}
          {stats.totalConsumed > 0 && (
            <Text style={styles.heroLabelDim}>· grade {grade.letter}</Text>
          )}
        </Text>

        {/* Meter */}
        <View style={styles.meterTrackOuter}>
          <LinearGradient
            colors={HEALTH_GRADIENT}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[
              StyleSheet.absoluteFill,
              { opacity: 0.32, borderRadius: 12 },
            ]}
          />
          <Animated.View
            style={[styles.meterFillClip, { width: fillWidth }]}
          >
            <LinearGradient
              colors={HEALTH_GRADIENT}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ width: METER_W, height: "100%" }}
            />
          </Animated.View>
          <Animated.View
            style={[
              styles.meterKnob,
              { left: knobLeft, borderColor: color },
            ]}
          />
        </View>

        <View style={styles.heroFooter}>
          <View style={styles.heroFooterCol}>
            <Text style={styles.heroFooterValue}>
              {stats.avgWeek > 0 ? stats.avgWeek.toFixed(1) : "—"}
            </Text>
            <Text style={styles.heroFooterLabel}>This week avg</Text>
          </View>
          <View style={styles.heroFooterDivider} />
          <View style={styles.heroFooterCol}>
            <Text style={styles.heroFooterValue}>{stats.totalConsumed}</Text>
            <Text style={styles.heroFooterLabel}>Items consumed</Text>
          </View>
          <View style={styles.heroFooterDivider} />
          <View style={styles.heroFooterCol}>
            <Text style={styles.heroFooterValue}>{stats.streakDays}</Text>
            <Text style={styles.heroFooterLabel}>Healthy streak</Text>
          </View>
        </View>
      </Animated.View>

      {/* Verdict card */}
      <Animated.View style={[styles.verdictCard, popStyle(0)]}>
        <View
          style={[
            styles.verdictIconWrap,
            { backgroundColor: verdict.color + "1f" },
          ]}
        >
          <Ionicons name={verdict.icon} size={20} color={verdict.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.verdictKicker}>WELLNESS COACH</Text>
          <Text style={styles.verdictText}>{verdict.text}</Text>
        </View>
      </Animated.View>

      {/* Distribution */}
      {stats.totalConsumed > 0 && (
        <Animated.View style={[styles.card, popStyle(1)]}>
          <View style={styles.cardHeader}>
            <Ionicons name="pie-chart" size={16} color="#0f9d8a" />
            <Text style={styles.cardTitle}>Consumption Mix</Text>
            <Text style={styles.cardSubtle}>{stats.totalConsumed} items</Text>
          </View>

          <View style={styles.stackBar}>
            <View
              style={{
                flex: stats.eatCount / total,
                backgroundColor: "#27ae60",
              }}
            />
            <View
              style={{
                flex: stats.limitCount / total,
                backgroundColor: "#f39c12",
              }}
            />
            <View
              style={{
                flex: stats.avoidCount / total,
                backgroundColor: "#e74c3c",
              }}
            />
          </View>

          <View style={styles.legendRow}>
            <LegendDot
              color="#27ae60"
              label="Healthy"
              count={stats.eatCount}
              percent={Math.round((stats.eatCount / total) * 100)}
            />
            <LegendDot
              color="#f39c12"
              label="Moderate"
              count={stats.limitCount}
              percent={Math.round((stats.limitCount / total) * 100)}
            />
            <LegendDot
              color="#e74c3c"
              label="Avoid"
              count={stats.avoidCount}
              percent={Math.round((stats.avoidCount / total) * 100)}
            />
          </View>
        </Animated.View>
      )}

      {/* Stats grid */}
      <Animated.View style={[styles.statsGrid, popStyle(2)]}>
        <StatTile
          icon="scan"
          accent="#0f9d8a"
          value={stats.totalScans}
          label="Total scans"
        />
        <StatTile
          icon="checkmark-circle"
          accent="#3a86ff"
          value={stats.totalConsumed}
          label="Consumed"
        />
        <StatTile
          icon="close-circle"
          accent="#e74c3c"
          value={stats.totalAvoided}
          label="Tagged avoid"
        />
        <StatTile
          icon="flame"
          accent="#fb8c00"
          value={stats.streakDays}
          label="Day streak"
        />
      </Animated.View>

      {/* Best & worst */}
      {(stats.best || stats.worst) && (
        <Animated.View style={[styles.card, popStyle(3)]}>
          <View style={styles.cardHeader}>
            <Ionicons name="ribbon" size={16} color="#0f9d8a" />
            <Text style={styles.cardTitle}>Highlights</Text>
          </View>

          {stats.best && (
            <Pressable
              style={({ pressed }) => [
                styles.highlightRow,
                pressed && { opacity: 0.85 },
              ]}
              onPress={() => setSelected(stats.best)}
            >
              <View style={[styles.highlightIcon, { backgroundColor: "#e7f7f1" }]}>
                <Ionicons name="trophy" size={16} color="#0f9d8a" />
              </View>
              {stats.best.image ? (
                <Image
                  source={{ uri: stats.best.image }}
                  style={styles.highlightThumb}
                  contentFit="cover"
                />
              ) : (
                <View style={[styles.highlightThumb, styles.thumbFallback]}>
                  <Ionicons name="fast-food" size={16} color="#aaa" />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.highlightKicker}>BEST PICK</Text>
                <Text style={styles.highlightName} numberOfLines={1}>
                  {stats.best.name}
                </Text>
              </View>
              <View
                style={[
                  styles.highlightScore,
                  { backgroundColor: getHealthColor(stats.best.score) },
                ]}
              >
                <Text style={styles.highlightScoreText}>{stats.best.score}</Text>
              </View>
            </Pressable>
          )}

          {stats.worst && stats.best?.id !== stats.worst.id && (
            <Pressable
              style={({ pressed }) => [
                styles.highlightRow,
                { marginTop: 10 },
                pressed && { opacity: 0.85 },
              ]}
              onPress={() => setSelected(stats.worst)}
            >
              <View style={[styles.highlightIcon, { backgroundColor: "#fde4e1" }]}>
                <Ionicons name="warning" size={16} color="#c0392b" />
              </View>
              {stats.worst.image ? (
                <Image
                  source={{ uri: stats.worst.image }}
                  style={styles.highlightThumb}
                  contentFit="cover"
                />
              ) : (
                <View style={[styles.highlightThumb, styles.thumbFallback]}>
                  <Ionicons name="fast-food" size={16} color="#aaa" />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.highlightKicker}>WATCH OUT</Text>
                <Text style={styles.highlightName} numberOfLines={1}>
                  {stats.worst.name}
                </Text>
              </View>
              <View
                style={[
                  styles.highlightScore,
                  { backgroundColor: getHealthColor(stats.worst.score) },
                ]}
              >
                <Text style={styles.highlightScoreText}>{stats.worst.score}</Text>
              </View>
            </Pressable>
          )}
        </Animated.View>
      )}

      {/* Empty state */}
      {stats.totalConsumed === 0 && (
        <Animated.View style={[styles.emptyCard, popStyle(4)]}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="pulse" size={36} color="#0f9d8a" />
          </View>
          <Text style={styles.emptyTitle}>No consumption data yet</Text>
          <Text style={styles.emptyText}>
            Scan products and tap{" "}
            <Text style={{ fontWeight: "700", color: "#0f9d8a" }}>
              Mark as Consumed
            </Text>{" "}
            on items you've actually eaten — your wellness rating will start
            building from there.
          </Text>
        </Animated.View>
      )}

      <HistoryDetailModal
        item={selected}
        visible={selected !== null}
        onClose={() => setSelected(null)}
      />
    </ScrollView>
  );
}

// ---------- subcomponents ----------

function StatTile({
  icon,
  value,
  label,
  accent,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  value: number;
  label: string;
  accent: string;
}) {
  return (
    <View style={styles.statTile}>
      <View style={[styles.statIcon, { backgroundColor: accent + "1f" }]}>
        <Ionicons name={icon} size={14} color={accent} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function LegendDot({
  color,
  label,
  count,
  percent,
}: {
  color: string;
  label: string;
  count: number;
  percent: number;
}) {
  return (
    <View style={styles.legendCol}>
      <View style={styles.legendDotRow}>
        <View style={[styles.legendDot, { backgroundColor: color }]} />
        <Text style={styles.legendLabel}>{label}</Text>
      </View>
      <Text style={styles.legendValue}>
        {count}{" "}
        <Text style={styles.legendPercent}>· {percent}%</Text>
      </Text>
    </View>
  );
}

// ---------- styles ----------

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#f5f7f6" },

  // header
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginTop: 6,
    marginBottom: 6,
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
  gradeChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    minWidth: 48,
    alignItems: "center",
  },
  gradeChipText: {
    color: "#fff",
    fontWeight: "900",
    letterSpacing: 0.4,
    fontSize: 16,
  },

  // hero
  heroCard: {
    marginTop: 16,
    borderRadius: 24,
    overflow: "hidden",
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 18,
    elevation: 6,
    shadowColor: "#0f9d8a",
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  heroBlob: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,255,255,0.08)",
    right: -80,
    top: -80,
  },
  heroBlob2: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(255,255,255,0.05)",
    left: -50,
    bottom: -60,
  },
  heroKicker: {
    color: "#d4f5ec",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.6,
  },
  heroScoreRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 8,
  },
  heroScore: {
    color: "#fff",
    fontSize: 56,
    fontWeight: "900",
    letterSpacing: -2,
  },
  heroScoreSlash: {
    color: "#d4f5ec",
    fontSize: 18,
    fontWeight: "700",
    marginLeft: 4,
  },
  heroLabel: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.4,
    marginTop: 2,
  },
  heroLabelDim: {
    color: "#d4f5ec",
    fontWeight: "700",
  },

  // meter inside hero
  meterTrackOuter: {
    height: 18,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.18)",
    marginTop: 18,
    overflow: "hidden",
    position: "relative",
  },
  meterFillClip: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    overflow: "hidden",
    borderRadius: 12,
  },
  meterKnob: {
    position: "absolute",
    top: -3,
    width: 18,
    height: 24,
    borderRadius: 9,
    backgroundColor: "#fff",
    borderWidth: 3,
  },

  heroFooter: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
  },
  heroFooterCol: {
    flex: 1,
    alignItems: "center",
  },
  heroFooterValue: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  heroFooterLabel: {
    color: "#d4f5ec",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginTop: 2,
  },
  heroFooterDivider: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(255,255,255,0.2)",
  },

  // verdict
  verdictCard: {
    marginTop: 14,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  verdictIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  verdictKicker: {
    color: "#7a8a86",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  verdictText: {
    fontSize: 13,
    color: "#0f1f1c",
    lineHeight: 19,
    fontWeight: "600",
    marginTop: 4,
  },

  // generic card
  card: {
    marginTop: 14,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0f1f1c",
    flex: 1,
  },
  cardSubtle: {
    fontSize: 11,
    color: "#7a8a86",
    fontWeight: "600",
  },

  // stack bar
  stackBar: {
    height: 14,
    flexDirection: "row",
    borderRadius: 7,
    overflow: "hidden",
    backgroundColor: "#eef0ee",
  },
  legendRow: {
    flexDirection: "row",
    marginTop: 14,
    gap: 8,
  },
  legendCol: {
    flex: 1,
  },
  legendDotRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#3a4a47",
    letterSpacing: 0.3,
  },
  legendValue: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0f1f1c",
    marginTop: 4,
  },
  legendPercent: {
    fontSize: 11,
    color: "#7a8a86",
    fontWeight: "600",
  },

  // stats grid
  statsGrid: {
    marginTop: 14,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  statTile: {
    width: "47.5%",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  statIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0f1f1c",
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 10.5,
    color: "#7a8a86",
    fontWeight: "700",
    letterSpacing: 0.5,
    marginTop: 1,
    textTransform: "uppercase",
  },

  // highlights
  highlightRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f9f8",
    padding: 10,
    borderRadius: 14,
    gap: 10,
  },
  highlightIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
  },
  highlightThumb: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#eef7f5",
  },
  thumbFallback: {
    justifyContent: "center",
    alignItems: "center",
  },
  highlightKicker: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: "#7a8a86",
  },
  highlightName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0f1f1c",
    marginTop: 2,
  },
  highlightScore: {
    minWidth: 32,
    height: 32,
    borderRadius: 10,
    paddingHorizontal: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  highlightScoreText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 14,
  },

  // empty
  emptyCard: {
    marginTop: 18,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 22,
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#e7f5f2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0f1f1c",
  },
  emptyText: {
    fontSize: 12.5,
    color: "#7a8a86",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
});
