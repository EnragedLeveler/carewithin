import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  getHealthColor,
  getHealthLabel,
  HEALTH_GRADIENT,
} from "@/utils/healthScore";
import type { HistoryItem } from "@/utils/storage";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_W - 28;
const METER_WIDTH = CARD_WIDTH - 36; // card padding 18 each side

interface Props {
  item: HistoryItem | null;
  visible: boolean;
  onClose: () => void;
}

export default function HistoryDetailModal({ item, visible, onClose }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.92)).current;
  const cardTranslate = useRef(new Animated.Value(24)).current;
  const meterProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible || !item) {
      opacity.setValue(0);
      cardScale.setValue(0.92);
      cardTranslate.setValue(24);
      meterProgress.setValue(0);
      return;
    }
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(cardScale, {
        toValue: 1,
        friction: 7,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.spring(cardTranslate, {
        toValue: 0,
        friction: 8,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.timing(meterProgress, {
        toValue: Math.max(0, Math.min(10, item.score)) / 10,
        duration: 1100,
        delay: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [visible, item, opacity, cardScale, cardTranslate, meterProgress]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(cardScale, {
        toValue: 0.94,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  };

  if (!item) return null;

  const score = Math.max(0, Math.min(10, item.score));
  const color = getHealthColor(score);
  const label = item.details?.label ?? getHealthLabel(score);
  const matched = item.matchedAllergens ?? [];
  const isAllergic = matched.length > 0;

  const fillWidth = meterProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, METER_WIDTH],
  });
  const indicatorLeft = meterProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, METER_WIDTH - 16],
    extrapolate: "clamp",
  });

  const ingredients = parseIngredients(item.details?.ingredients);
  const nutrients = item.details?.nutrients;
  const pros = item.details?.pros ?? [];
  const cons = item.details?.cons ?? [];

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <Animated.View style={[styles.fill, { opacity }]}>
        {/* Blurred backdrop */}
        <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill}>
          <Pressable style={styles.fill} onPress={handleClose} />
        </BlurView>

        <View style={styles.centerWrap} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.card,
              {
                transform: [
                  { translateY: cardTranslate },
                  { scale: cardScale },
                ],
              },
            ]}
          >
            {/* Header bar */}
            <View
              style={[
                styles.headerBar,
                { backgroundColor: color },
              ]}
            >
              <View style={styles.scoreBadge}>
                <Text style={styles.scoreBadgeNum}>{score}</Text>
                <Text style={styles.scoreBadgeSlash}>/10</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.headerKicker}>SAVED SCAN</Text>
                <Text style={styles.headerLabel}>
                  {label} · {item.tag}
                </Text>
              </View>
              <Pressable style={styles.closeBtn} onPress={handleClose} hitSlop={8}>
                <Ionicons name="close" size={18} color="#fff" />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 18, paddingBottom: 22 }}
              style={{ maxHeight: SCREEN_H * 0.78 }}
            >
              {/* Hero */}
              <View style={styles.heroRow}>
                <View style={styles.heroImageWrap}>
                  {item.image ? (
                    <Image
                      source={{ uri: item.image }}
                      style={styles.heroImage}
                      contentFit="cover"
                      transition={300}
                    />
                  ) : (
                    <View style={[styles.heroImage, styles.heroFallback]}>
                      <Ionicons name="fast-food" size={28} color="#aaa" />
                    </View>
                  )}
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.heroName} numberOfLines={2}>
                    {item.name}
                  </Text>
                  {!!item.details?.brand && (
                    <Text style={styles.heroBrand}>{item.details.brand}</Text>
                  )}
                  <Text style={styles.heroMeta}>
                    Scanned{" "}
                    {new Date(item.timestamp).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                    {item.consumed ? " · Consumed" : ""}
                  </Text>
                </View>
              </View>

              {/* Badges */}
              {(item.details?.nutriscoreGrade ||
                typeof item.details?.novaGroup === "number" ||
                (item.details?.additivesCount ?? 0) > 0) && (
                <View style={styles.badgeRow}>
                  {item.details?.nutriscoreGrade && (
                    <Badge
                      label="NUTRI-SCORE"
                      value={item.details.nutriscoreGrade.toUpperCase()}
                      color={nutriscoreColor(item.details.nutriscoreGrade)}
                    />
                  )}
                  {typeof item.details?.novaGroup === "number" && (
                    <Badge
                      label="NOVA"
                      value={String(item.details.novaGroup)}
                      color={novaColor(item.details.novaGroup)}
                    />
                  )}
                  {(item.details?.additivesCount ?? 0) > 0 && (
                    <Badge
                      label="ADDITIVES"
                      value={String(item.details!.additivesCount)}
                      color={
                        (item.details!.additivesCount ?? 0) >= 5
                          ? "#c0392b"
                          : "#7d6c34"
                      }
                    />
                  )}
                </View>
              )}

              {/* Allergy alert */}
              {isAllergic && (
                <View style={styles.allergyBanner}>
                  <LinearGradient
                    colors={["#ef4444", "#b91c1c"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Ionicons name="warning" size={18} color="#fff" />
                  <Text style={styles.allergyText} numberOfLines={2}>
                    Contains your allergens: {matched.join(", ")}
                  </Text>
                </View>
              )}

              {/* Meter */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="pulse" size={14} color="#0f9d8a" />
                  <Text style={styles.sectionTitle}>Health Score</Text>
                </View>
                <View style={styles.meterTrackOuter}>
                  <LinearGradient
                    colors={HEALTH_GRADIENT}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[
                      StyleSheet.absoluteFill,
                      { opacity: 0.18, borderRadius: 10 },
                    ]}
                  />
                  <Animated.View
                    style={[styles.meterFillClip, { width: fillWidth }]}
                  >
                    <LinearGradient
                      colors={HEALTH_GRADIENT}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{ width: METER_WIDTH, height: "100%" }}
                    />
                  </Animated.View>
                  <Animated.View
                    style={[
                      styles.meterKnob,
                      { left: indicatorLeft, borderColor: color },
                    ]}
                  />
                </View>
                <View style={styles.meterScale}>
                  <Text style={[styles.meterScaleText, { color: "#e74c3c" }]}>
                    Junk
                  </Text>
                  <Text style={[styles.meterScaleText, { color: "#f39c12" }]}>
                    Moderate
                  </Text>
                  <Text style={[styles.meterScaleText, { color: "#27ae60" }]}>
                    Healthy
                  </Text>
                </View>
              </View>

              {/* Pros / Cons */}
              {(pros.length > 0 || cons.length > 0) && (
                <View style={styles.row2col}>
                  <View style={[styles.halfCard, styles.prosCard]}>
                    <View style={styles.halfHeader}>
                      <Ionicons name="thumbs-up" size={12} color="#0f9d8a" />
                      <Text style={[styles.halfTitle, { color: "#0f9d8a" }]}>
                        Pros
                      </Text>
                    </View>
                    {pros.length === 0 ? (
                      <Text style={styles.halfEmpty}>—</Text>
                    ) : (
                      pros.slice(0, 4).map((p, i) => (
                        <View key={i} style={styles.bulletRow}>
                          <View
                            style={[
                              styles.bulletDot,
                              { backgroundColor: "#0f9d8a" },
                            ]}
                          />
                          <Text style={styles.bulletText}>{p}</Text>
                        </View>
                      ))
                    )}
                  </View>
                  <View style={[styles.halfCard, styles.consCard]}>
                    <View style={styles.halfHeader}>
                      <Ionicons name="thumbs-down" size={12} color="#c0392b" />
                      <Text style={[styles.halfTitle, { color: "#c0392b" }]}>
                        Cons
                      </Text>
                    </View>
                    {cons.length === 0 ? (
                      <Text style={styles.halfEmpty}>—</Text>
                    ) : (
                      cons.slice(0, 4).map((c, i) => (
                        <View key={i} style={styles.bulletRow}>
                          <View
                            style={[
                              styles.bulletDot,
                              { backgroundColor: "#c0392b" },
                            ]}
                          />
                          <Text style={styles.bulletText}>{c}</Text>
                        </View>
                      ))
                    )}
                  </View>
                </View>
              )}

              {/* Nutrients */}
              {nutrients && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="nutrition" size={14} color="#0f9d8a" />
                    <Text style={styles.sectionTitle}>Nutrients per 100g</Text>
                  </View>
                  <View style={styles.nutGrid}>
                    <NTile
                      icon="flame"
                      label="Calories"
                      value={
                        nutrients.energy > 0
                          ? `${Math.round(nutrients.energy)} kcal`
                          : "—"
                      }
                      accent="#fb8c00"
                    />
                    <NTile
                      icon="ice-cream"
                      label="Sugar"
                      value={fmtG(nutrients.sugar)}
                      accent="#ec407a"
                      warn={nutrients.sugar >= 15}
                    />
                    <NTile
                      icon="water"
                      label="Salt"
                      value={fmtG(nutrients.salt, 2)}
                      accent="#3a86ff"
                      warn={nutrients.salt >= 1}
                    />
                    <NTile
                      icon="restaurant"
                      label="Fat"
                      value={fmtG(nutrients.fat)}
                      accent="#ffb300"
                      warn={nutrients.fat >= 17.5}
                    />
                    <NTile
                      icon="warning"
                      label="Sat Fat"
                      value={fmtG(nutrients.saturatedFat)}
                      accent="#d84315"
                      warn={nutrients.saturatedFat >= 5}
                    />
                    <NTile
                      icon="leaf"
                      label="Fiber"
                      value={fmtG(nutrients.fiber)}
                      accent="#43a047"
                      good={nutrients.fiber >= 3}
                    />
                    <NTile
                      icon="egg"
                      label="Protein"
                      value={fmtG(nutrients.protein)}
                      accent="#0f9d8a"
                      good={nutrients.protein >= 6}
                    />
                    <NTile
                      icon="cube"
                      label="Carbs"
                      value={fmtG(nutrients.carbs)}
                      accent="#7e57c2"
                    />
                  </View>
                </View>
              )}

              {/* Ingredients */}
              {ingredients.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Ionicons name="list" size={14} color="#0f9d8a" />
                    <Text style={styles.sectionTitle}>
                      Ingredients ({ingredients.length})
                    </Text>
                  </View>
                  <View style={styles.chipRow}>
                    {ingredients.map((ing, i) => {
                      const flagged = matched.some((a) =>
                        ing.toLowerCase().includes(a.toLowerCase()),
                      );
                      return (
                        <View
                          key={`${ing}-${i}`}
                          style={[
                            styles.chip,
                            flagged && {
                              backgroundColor: "#ffe0e0",
                              borderColor: "#e74c3c",
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              flagged && {
                                color: "#c0392b",
                                fontWeight: "700",
                              },
                            ]}
                          >
                            {ing}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Empty fallback when older history items don't have details */}
              {!nutrients && ingredients.length === 0 && (
                <View style={styles.legacyNote}>
                  <Ionicons name="information-circle" size={16} color="#7a8a86" />
                  <Text style={styles.legacyNoteText}>
                    This scan was saved before full details were captured. Re-scan
                    the product to refresh its information.
                  </Text>
                </View>
              )}
            </ScrollView>
          </Animated.View>
        </View>
      </Animated.View>
    </Modal>
  );
}

// ---------- subcomponents ----------

function Badge({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.badgeKicker}>{label}</Text>
      <Text style={styles.badgeValue}>{value}</Text>
    </View>
  );
}

function NTile({
  icon,
  label,
  value,
  accent,
  warn,
  good,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  value: string;
  accent: string;
  warn?: boolean;
  good?: boolean;
}) {
  const tone = warn ? "#c0392b" : good ? "#0f9d8a" : "#1a1a1a";
  return (
    <View style={styles.tile}>
      <View style={[styles.tileIconWrap, { backgroundColor: accent + "1f" }]}>
        <Ionicons name={icon} size={12} color={accent} />
      </View>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={[styles.tileValue, { color: tone }]}>{value}</Text>
    </View>
  );
}

// ---------- helpers ----------

function fmtG(n: number, digits = 1): string {
  if (!Number.isFinite(n) || n <= 0) return "—";
  return `${n.toFixed(digits)} g`;
}

function parseIngredients(text?: string): string[] {
  if (!text || text === "No ingredients available") return [];
  return text
    .replace(/_/g, "")
    .split(/[,;]/)
    .map((s) => s.trim().replace(/^\(|\)$/g, ""))
    .filter((s) => s.length > 0 && s.length <= 80)
    .slice(0, 14);
}

function nutriscoreColor(grade: string): string {
  switch (grade.toLowerCase()) {
    case "a":
      return "#038b41";
    case "b":
      return "#85bb2f";
    case "c":
      return "#ffb800";
    case "d":
      return "#ee8100";
    case "e":
      return "#e63e11";
    default:
      return "#7a8a86";
  }
}

function novaColor(group: number): string {
  if (group <= 1) return "#27ae60";
  if (group === 2) return "#7cb342";
  if (group === 3) return "#f39c12";
  return "#c0392b";
}

// ---------- styles ----------

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centerWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    padding: 14,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: "#fff",
    borderRadius: 24,
    overflow: "hidden",
    elevation: 16,
    shadowColor: "#000",
    shadowOpacity: 0.28,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
  },

  // header
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  scoreBadge: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.22)",
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
  },
  scoreBadgeNum: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  scoreBadgeSlash: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
    opacity: 0.85,
    marginLeft: 2,
  },
  headerKicker: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
    opacity: 0.92,
  },
  headerLabel: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.3,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.22)",
    justifyContent: "center",
    alignItems: "center",
  },

  // hero
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  heroImageWrap: {
    width: 84,
    height: 84,
    borderRadius: 16,
    backgroundColor: "#eef7f5",
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  heroImage: { width: "100%", height: "100%" },
  heroFallback: {
    backgroundColor: "#eef7f5",
    justifyContent: "center",
    alignItems: "center",
  },
  heroName: {
    fontSize: 15.5,
    fontWeight: "800",
    color: "#0f1f1c",
    letterSpacing: -0.2,
  },
  heroBrand: {
    fontSize: 11.5,
    color: "#7a8a86",
    marginTop: 2,
    fontWeight: "600",
  },
  heroMeta: {
    fontSize: 11,
    color: "#9aa6a3",
    marginTop: 4,
  },

  // badges
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 14,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    minWidth: 64,
    alignItems: "center",
  },
  badgeKicker: {
    color: "#fff",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1.1,
    opacity: 0.95,
  },
  badgeValue: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 0.3,
    marginTop: 1,
  },

  // allergy banner inside the card
  allergyBanner: {
    marginTop: 14,
    borderRadius: 14,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  allergyText: {
    flex: 1,
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },

  // sections
  section: {
    marginTop: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#0f1f1c",
    letterSpacing: 0.3,
  },

  // meter
  meterTrackOuter: {
    height: 16,
    borderRadius: 10,
    backgroundColor: "#eef0ee",
    overflow: "hidden",
    position: "relative",
  },
  meterFillClip: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    overflow: "hidden",
    borderRadius: 10,
  },
  meterKnob: {
    position: "absolute",
    top: -3,
    width: 16,
    height: 22,
    borderRadius: 8,
    backgroundColor: "#fff",
    borderWidth: 3,
  },
  meterScale: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  meterScaleText: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.3,
  },

  // pros/cons
  row2col: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
  },
  halfCard: {
    flex: 1,
    backgroundColor: "#f5f9f8",
    borderRadius: 14,
    padding: 11,
    minHeight: 80,
  },
  prosCard: { borderLeftWidth: 3, borderLeftColor: "#0f9d8a" },
  consCard: { borderLeftWidth: 3, borderLeftColor: "#c0392b" },
  halfHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 6,
  },
  halfTitle: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  halfEmpty: {
    fontSize: 11,
    color: "#a0a8a5",
  },
  bulletRow: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 3,
  },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 6,
  },
  bulletText: {
    flex: 1,
    fontSize: 11.5,
    color: "#3a4a47",
    lineHeight: 16,
  },

  // nutrient grid
  nutGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tile: {
    width: "47%",
    backgroundColor: "#f5f9f8",
    borderRadius: 12,
    padding: 10,
  },
  tileIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 7,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  tileLabel: {
    fontSize: 10,
    color: "#7a8a86",
    fontWeight: "700",
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  tileValue: {
    fontSize: 13,
    fontWeight: "800",
    marginTop: 2,
    letterSpacing: -0.2,
  },

  // chips
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  chip: {
    backgroundColor: "#eef7f5",
    borderColor: "#d8ebe7",
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
  },
  chipText: {
    fontSize: 11,
    color: "#0f1f1c",
    fontWeight: "600",
  },

  legacyNote: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#f5f7f6",
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
    alignItems: "flex-start",
  },
  legacyNoteText: {
    flex: 1,
    fontSize: 11.5,
    color: "#7a8a86",
    lineHeight: 16,
  },
});
