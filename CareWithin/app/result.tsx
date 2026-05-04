import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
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

import { patchHistoryItem } from "@/utils/api";
import {
  getHealthColor,
  getHealthLabel,
  HEALTH_GRADIENT,
  type HealthLabel,
  type HealthTag,
} from "@/utils/healthScore";
import { setConsumed } from "@/utils/storage";

// ---------- constants ----------

const { width: SCREEN_W } = Dimensions.get("window");
const METER_WIDTH = SCREEN_W - 32 * 2; // card padding (32) on each side

const FUN_FACTS = [
  "Honey never spoils — sealed jars from Egyptian tombs are still edible after 3000+ years.",
  "Apples float because they are 25% air. That's also why they bob so well.",
  "Dark chocolate (70%+) is rich in flavanols that support heart health — in moderation.",
  "Salt was once so valuable that Roman soldiers were partly paid in it — the root of 'salary'.",
  "Carrots were originally purple. The orange variety was bred in 17th-century Netherlands.",
  "A single avocado has more potassium than a banana.",
  "Spicy food doesn't actually burn you — capsaicin tricks your pain receptors.",
  "Bananas are technically berries, but strawberries aren't.",
  "Cucumbers are 96% water — basically nature's hydration snack.",
  "The strongest muscle in your body, by force, is the masseter — the jaw muscle you chew with.",
  "Nutmeg is mildly hallucinogenic in large doses — that's why it's used so sparingly.",
  "Tomatoes were considered poisonous in 18th-century Europe because aristocrats ate them off pewter plates.",
  "Your tongue's taste map is a myth — every taste bud detects every flavor.",
  "Almonds are seeds of the fruit of the almond tree, related to peaches.",
  "Pineapples take about 2 years to grow a single fruit.",
  "Eating slowly can cut calorie intake by ~10% — the brain needs ~20 min to register fullness.",
  "Oats contain beta-glucan, a fiber proven to lower LDL cholesterol.",
  "Frozen vegetables can be more nutrient-dense than 'fresh' ones shipped long distances.",
  "Onions and garlic make you tear up because of sulfur compounds released when their cells break.",
  "Most table salt is iodized — a public-health win that prevents goiter and developmental issues.",
];

// ---------- types from params ----------

interface NutrientPayload {
  energy: number;
  sugar: number;
  salt: number;
  fat: number;
  saturatedFat: number;
  fiber: number;
  protein: number;
  carbs: number;
}

interface ExtrasPayload {
  brand?: string;
  servingSize?: string;
  quantity?: string;
  nutriscoreGrade?: string | null;
  novaGroup?: number | null;
  additivesCount?: number;
  nutrients?: NutrientPayload;
  pros?: string[];
  cons?: string[];
  advice?: string[];
}

// ---------- screen ----------

export default function ResultScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();

  const id = (params.id as string) || "";
  const name = (params.name as string) || "Unknown Product";
  const image = (params.image as string) || "https://via.placeholder.com/150";
  const ingredientsText = (params.ingredients as string) || "";
  const tag = ((params.tag as string) || "LIMIT") as HealthTag;
  const labelParam = (params.label as string) || "";
  const calories = (params.calories as string) || "N/A";
  const numericScore = Math.max(0, Math.min(10, Number(params.score) || 0));

  const matchedAllergens = ((params.allergens as string) || "")
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);
  const isAllergic = matchedAllergens.length > 0;

  const extras: ExtrasPayload = useMemo(() => {
    try {
      return JSON.parse((params.extras as string) || "{}") as ExtrasPayload;
    } catch {
      return {};
    }
  }, [params.extras]);

  const nutrients: NutrientPayload =
    extras.nutrients ?? {
      energy: Number(calories) || 0,
      sugar: 0,
      salt: 0,
      fat: 0,
      saturatedFat: 0,
      fiber: 0,
      protein: 0,
      carbs: 0,
    };
  const pros = extras.pros ?? [];
  const cons = extras.cons ?? [];
  const advice = extras.advice ?? [];

  const ingredients = useMemo(() => {
    if (!ingredientsText || ingredientsText === "No ingredients available")
      return [];
    return ingredientsText
      .replace(/_/g, "")
      .split(/[,;]/)
      .map((s) => s.trim().replace(/^\(|\)$/g, ""))
      .filter((s) => s.length > 0 && s.length <= 80)
      .slice(0, 14);
  }, [ingredientsText]);

  const color = getHealthColor(numericScore);
  const label =
    (labelParam as HealthLabel) || getHealthLabel(numericScore);

  const randomFact = useMemo(
    () => FUN_FACTS[Math.floor(Math.random() * FUN_FACTS.length)],
    [],
  );

  // ---------- mark consumed ----------

  const [consumed, setConsumedLocal] = useState(false);
  const [marking, setMarking] = useState(false);

  const onMarkConsumed = async () => {
    if (isAllergic || !id) return;
    setMarking(true);
    try {
      const updated = await setConsumed(id, true);
      if (updated) {
        setConsumedLocal(true);
        patchHistoryItem(id, { consumed: true }).catch(() => {});
      }
    } catch (err) {
      Alert.alert("Error", (err as Error).message);
    } finally {
      setMarking(false);
    }
  };

  // ---------- entry animations ----------

  // Disclaimer pops in first (delay 0). Then each numbered section staggers.
  const disclaimerAnim = useRef(new Animated.Value(0)).current;
  const sections = useRef([
    new Animated.Value(0), // 0: hero
    new Animated.Value(0), // 1: meter
    new Animated.Value(0), // 2: allergy / pros-cons
    new Animated.Value(0), // 3: nutrients
    new Animated.Value(0), // 4: ingredients
    new Animated.Value(0), // 5: advice
    new Animated.Value(0), // 6: fun fact
    new Animated.Value(0), // 7: buttons
  ]).current;

  // Animated meter fill (0..1).
  const meterProgress = useRef(new Animated.Value(0)).current;
  // Score count-up.
  const scoreCounter = useRef(new Animated.Value(0)).current;
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    const disclaimerEntry = Animated.timing(disclaimerAnim, {
      toValue: 1,
      duration: 480,
      delay: 0,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const entries = sections.map((v, i) =>
      Animated.timing(v, {
        toValue: 1,
        duration: 480,
        delay: 120 + i * 90,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    );
    Animated.parallel([disclaimerEntry, ...entries]).start();

    Animated.timing(meterProgress, {
      toValue: numericScore / 10,
      duration: 1200,
      delay: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    const counter = Animated.timing(scoreCounter, {
      toValue: numericScore,
      duration: 1100,
      delay: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    const sub = scoreCounter.addListener(({ value }) =>
      setDisplayScore(value),
    );
    counter.start();

    return () => {
      scoreCounter.removeListener(sub);
    };
    // We intentionally do not depend on `numericScore` changing mid-screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const popStyle = (i: number) => ({
    opacity: sections[i],
    transform: [
      {
        translateY: sections[i].interpolate({
          inputRange: [0, 1],
          outputRange: [22, 0],
        }),
      },
      {
        scale: sections[i].interpolate({
          inputRange: [0, 1],
          outputRange: [0.96, 1],
        }),
      },
    ],
  });

  const fillWidth = meterProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, METER_WIDTH],
  });
  const indicatorLeft = meterProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, METER_WIDTH - 18],
    extrapolate: "clamp",
  });

  return (
    <View style={styles.root}>
      {/* Top header */}
      <View
        style={[
          styles.topBar,
          { paddingTop: insets.top + 8, paddingBottom: 10 },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.iconBtn,
            pressed && { opacity: 0.7 },
          ]}
          hitSlop={10}
        >
          <Ionicons name="chevron-back" size={20} color="#0f1f1c" />
        </Pressable>
        <Text style={styles.topTitle}>Scan Result</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 8,
          paddingBottom: insets.bottom + 32,
        }}
      >
        {/* 0. DISCLAIMER — pops in first, always visible */}
        <Animated.View
          style={[
            styles.disclaimerCard,
            {
              opacity: disclaimerAnim,
              transform: [
                {
                  translateY: disclaimerAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-10, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={["#fff8e1", "#fff3cd"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.disclaimerIconWrap}>
            <Ionicons name="information-circle" size={22} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.disclaimerKicker}>HEADS UP — NOT MEDICAL ADVICE</Text>
            <Text style={styles.disclaimerBody}>
              This score is generated from open product databases (OpenFoodFacts,
              Nutri-Score, NOVA) and is{" "}
              <Text style={styles.disclaimerStrong}>
                not clinically or scientifically verified
              </Text>
              . Treat it as a guideline, not a diagnosis. Talk to a registered
              dietitian or doctor for personal health decisions.
            </Text>
          </View>
        </Animated.View>

        {/* 1. Allergy alert (if any) */}
        {isAllergic && (
          <Animated.View style={[styles.allergyBanner, popStyle(0)]}>
            <LinearGradient
              colors={["#ef4444", "#b91c1c"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.allergyIconWrap}>
              <Ionicons name="warning" size={22} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.allergyTitle}>ALLERGY ALERT</Text>
              <Text style={styles.allergyText} numberOfLines={3}>
                Contains: {matchedAllergens.join(", ")}. Strictly do not
                consume.
              </Text>
            </View>
          </Animated.View>
        )}

        {/* 2. Hero — image, name, brand, badges */}
        <Animated.View style={[styles.heroCard, popStyle(0)]}>
          <View style={styles.heroImageWrap}>
            <Image
              source={{ uri: image }}
              style={styles.heroImage}
              contentFit="cover"
              transition={400}
            />
          </View>
          <Text style={styles.heroName} numberOfLines={2}>
            {name}
          </Text>
          {!!extras.brand && (
            <Text style={styles.heroBrand}>{extras.brand}</Text>
          )}
          {(extras.servingSize || extras.quantity) && (
            <Text style={styles.heroMeta}>
              {extras.servingSize ? `Serving: ${extras.servingSize}` : ""}
              {extras.servingSize && extras.quantity ? "  ·  " : ""}
              {extras.quantity ? `Pack: ${extras.quantity}` : ""}
            </Text>
          )}

          <View style={styles.badgeRow}>
            {extras.nutriscoreGrade && (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: nutriscoreColor(extras.nutriscoreGrade) },
                ]}
              >
                <Text style={styles.badgeKicker}>NUTRI-SCORE</Text>
                <Text style={styles.badgeValue}>
                  {extras.nutriscoreGrade.toUpperCase()}
                </Text>
              </View>
            )}
            {typeof extras.novaGroup === "number" && (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: novaColor(extras.novaGroup) },
                ]}
              >
                <Text style={styles.badgeKicker}>NOVA</Text>
                <Text style={styles.badgeValue}>{extras.novaGroup}</Text>
              </View>
            )}
            {typeof extras.additivesCount === "number" &&
              extras.additivesCount > 0 && (
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor:
                        extras.additivesCount >= 5 ? "#c0392b" : "#7d6c34",
                    },
                  ]}
                >
                  <Text style={styles.badgeKicker}>ADDITIVES</Text>
                  <Text style={styles.badgeValue}>{extras.additivesCount}</Text>
                </View>
              )}
          </View>
        </Animated.View>

        {/* 3. Health meter */}
        <Animated.View style={[styles.meterCard, popStyle(1)]}>
          <View style={styles.meterHeader}>
            <View>
              <Text style={styles.meterKicker}>HEALTH SCORE</Text>
              <Text style={styles.meterTitle}>How healthy is this?</Text>
            </View>
            <View style={[styles.scoreBubble, { backgroundColor: color }]}>
              <Text style={styles.scoreBubbleNum}>
                {Math.round(displayScore)}
              </Text>
              <Text style={styles.scoreBubbleSlash}>/10</Text>
            </View>
          </View>

          {/* Meter track + fill + indicator */}
          <View style={styles.meterTrackOuter}>
            {/* faint full gradient (background) */}
            <LinearGradient
              colors={HEALTH_GRADIENT}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[StyleSheet.absoluteFill, { opacity: 0.18, borderRadius: 12 }]}
            />
            {/* animated fill — clipping wrapper expands left→right */}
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
            {/* indicator knob */}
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

          <View
            style={[
              styles.labelPill,
              { backgroundColor: color + "22", borderColor: color },
            ]}
          >
            <Ionicons
              name={
                tag === "EAT"
                  ? "checkmark-circle"
                  : tag === "LIMIT"
                    ? "alert-circle"
                    : "close-circle"
              }
              size={16}
              color={color}
            />
            <Text style={[styles.labelPillText, { color }]}>
              {label} · {tag}
            </Text>
          </View>
        </Animated.View>

        {/* 4. Pros / Cons */}
        {(pros.length > 0 || cons.length > 0) && (
          <Animated.View style={[styles.row2col, popStyle(2)]}>
            <View style={[styles.halfCard, styles.prosCard]}>
              <View style={styles.halfHeader}>
                <Ionicons name="thumbs-up" size={14} color="#0f9d8a" />
                <Text style={[styles.halfTitle, { color: "#0f9d8a" }]}>
                  Pros
                </Text>
              </View>
              {pros.length === 0 ? (
                <Text style={styles.halfEmpty}>—</Text>
              ) : (
                pros.map((p, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <View
                      style={[styles.bulletDot, { backgroundColor: "#0f9d8a" }]}
                    />
                    <Text style={styles.bulletText}>{p}</Text>
                  </View>
                ))
              )}
            </View>
            <View style={[styles.halfCard, styles.consCard]}>
              <View style={styles.halfHeader}>
                <Ionicons name="thumbs-down" size={14} color="#c0392b" />
                <Text style={[styles.halfTitle, { color: "#c0392b" }]}>
                  Cons
                </Text>
              </View>
              {cons.length === 0 ? (
                <Text style={styles.halfEmpty}>—</Text>
              ) : (
                cons.map((c, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <View
                      style={[styles.bulletDot, { backgroundColor: "#c0392b" }]}
                    />
                    <Text style={styles.bulletText}>{c}</Text>
                  </View>
                ))
              )}
            </View>
          </Animated.View>
        )}

        {/* 5. Nutrient grid */}
        <Animated.View style={[styles.card, popStyle(3)]}>
          <View style={styles.cardHeader}>
            <Ionicons name="nutrition" size={16} color="#0f9d8a" />
            <Text style={styles.cardTitle}>Nutrient Breakdown</Text>
            <Text style={styles.cardSubtle}>per 100g</Text>
          </View>
          <View style={styles.nutGrid}>
            <NutritionTile
              icon="flame"
              label="Calories"
              value={
                nutrients.energy > 0
                  ? `${Math.round(nutrients.energy)} kcal`
                  : "—"
              }
              accent="#fb8c00"
            />
            <NutritionTile
              icon="cube"
              label="Carbs"
              value={fmtG(nutrients.carbs)}
              accent="#7e57c2"
            />
            <NutritionTile
              icon="ice-cream"
              label="Sugar"
              value={fmtG(nutrients.sugar)}
              accent="#ec407a"
              warn={nutrients.sugar >= 15}
            />
            <NutritionTile
              icon="egg"
              label="Protein"
              value={fmtG(nutrients.protein)}
              accent="#0f9d8a"
              good={nutrients.protein >= 6}
            />
            <NutritionTile
              icon="water"
              label="Salt"
              value={fmtG(nutrients.salt, 2)}
              accent="#3a86ff"
              warn={nutrients.salt >= 1}
            />
            <NutritionTile
              icon="leaf"
              label="Fiber"
              value={fmtG(nutrients.fiber)}
              accent="#43a047"
              good={nutrients.fiber >= 3}
            />
            <NutritionTile
              icon="restaurant"
              label="Fat"
              value={fmtG(nutrients.fat)}
              accent="#ffb300"
              warn={nutrients.fat >= 17.5}
            />
            <NutritionTile
              icon="warning"
              label="Sat Fat"
              value={fmtG(nutrients.saturatedFat)}
              accent="#d84315"
              warn={nutrients.saturatedFat >= 5}
            />
          </View>
        </Animated.View>

        {/* 6. Ingredients */}
        {ingredients.length > 0 && (
          <Animated.View style={[styles.card, popStyle(4)]}>
            <View style={styles.cardHeader}>
              <Ionicons name="list" size={16} color="#0f9d8a" />
              <Text style={styles.cardTitle}>Ingredients</Text>
              <Text style={styles.cardSubtle}>top {ingredients.length}</Text>
            </View>
            <View style={styles.chipRow}>
              {ingredients.map((ing, i) => {
                const isAllergen = matchedAllergens.some((a) =>
                  ing.toLowerCase().includes(a.toLowerCase()),
                );
                return (
                  <View
                    key={`${ing}-${i}`}
                    style={[
                      styles.chip,
                      isAllergen && {
                        backgroundColor: "#ffe0e0",
                        borderColor: "#e74c3c",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isAllergen && { color: "#c0392b", fontWeight: "700" },
                      ]}
                    >
                      {ing}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        )}

        {/* 7. Consumption advice */}
        {advice.length > 0 && (
          <Animated.View style={[styles.card, popStyle(5)]}>
            <View style={styles.cardHeader}>
              <Ionicons name="bulb" size={16} color="#0f9d8a" />
              <Text style={styles.cardTitle}>How to consume it</Text>
            </View>
            {advice.map((a, i) => (
              <View key={i} style={styles.adviceRow}>
                <Ionicons
                  name="arrow-forward-circle"
                  size={14}
                  color="#0f9d8a"
                  style={{ marginTop: 2 }}
                />
                <Text style={styles.adviceText}>{a}</Text>
              </View>
            ))}
          </Animated.View>
        )}

        {/* 8. Fun fact */}
        <Animated.View style={[styles.factCard, popStyle(6)]}>
          <LinearGradient
            colors={["#0f9d8a", "#0a7d6c"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.factIconWrap}>
            <Ionicons name="sparkles" size={18} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.factKicker}>DID YOU KNOW?</Text>
            <Text style={styles.factText}>{randomFact}</Text>
          </View>
        </Animated.View>

        {/* 9. Buttons */}
        <Animated.View style={[{ marginTop: 18 }, popStyle(7)]}>
          <Pressable
            onPress={onMarkConsumed}
            disabled={isAllergic || consumed || marking}
            style={({ pressed }) => [
              styles.primaryBtn,
              {
                backgroundColor: isAllergic
                  ? "#b0b6bb"
                  : consumed
                    ? "#7a8a86"
                    : "#3a86ff",
              },
              pressed && !(isAllergic || consumed) && { opacity: 0.85 },
            ]}
          >
            <Ionicons
              name={consumed ? "checkmark-circle" : "restaurant"}
              size={18}
              color="#fff"
            />
            <Text style={styles.primaryBtnText}>
              {isAllergic
                ? "Locked: contains your allergens"
                : consumed
                  ? "Marked as Consumed"
                  : marking
                    ? "Saving…"
                    : "Mark as Consumed"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.replace("/(tabs)/scan")}
            style={({ pressed }) => [
              styles.secondaryBtn,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons name="scan" size={18} color="#fff" />
            <Text style={styles.primaryBtnText}>Scan Another</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// ---------- subcomponents ----------

interface TileProps {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  value: string;
  accent: string;
  warn?: boolean;
  good?: boolean;
}

function NutritionTile({ icon, label, value, accent, warn, good }: TileProps) {
  const tone = warn ? "#c0392b" : good ? "#0f9d8a" : "#1a1a1a";
  return (
    <View style={styles.tile}>
      <View
        style={[styles.tileIconWrap, { backgroundColor: accent + "1f" }]}
      >
        <Ionicons name={icon} size={14} color={accent} />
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
  return "#c0392b"; // 4
}

// ---------- styles ----------

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#f5f7f6" },

  topBar: {
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f5f7f6",
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f1f1c",
    letterSpacing: 0.2,
  },

  // Disclaimer (always visible at top)
  disclaimerCard: {
    marginTop: 4,
    borderRadius: 18,
    overflow: "hidden",
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderWidth: 1.2,
    borderColor: "#f0c64d",
    marginBottom: 10,
  },
  disclaimerIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f0a020",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 1,
  },
  disclaimerKicker: {
    color: "#7a4f00",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.4,
  },
  disclaimerBody: {
    color: "#6b4500",
    fontSize: 12.5,
    marginTop: 5,
    lineHeight: 18,
  },
  disclaimerStrong: {
    fontWeight: "800",
    color: "#5a3a00",
  },

  // Allergy banner
  allergyBanner: {
    marginTop: 6,
    borderRadius: 18,
    overflow: "hidden",
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  allergyIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },
  allergyTitle: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 12,
    letterSpacing: 1.5,
  },
  allergyText: {
    color: "#fff",
    fontSize: 12.5,
    marginTop: 3,
    lineHeight: 17,
  },

  // Hero
  heroCard: {
    marginTop: 12,
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 18,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  heroImageWrap: {
    width: 132,
    height: 132,
    borderRadius: 18,
    backgroundColor: "#eef7f5",
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  heroImage: { width: "100%", height: "100%" },
  heroName: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0f1f1c",
    textAlign: "center",
    letterSpacing: -0.2,
  },
  heroBrand: {
    fontSize: 12,
    color: "#7a8a86",
    marginTop: 4,
    fontWeight: "600",
    letterSpacing: 0.4,
  },
  heroMeta: {
    fontSize: 11.5,
    color: "#9aa6a3",
    marginTop: 4,
  },

  // badges
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 14,
    justifyContent: "center",
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    minWidth: 70,
    alignItems: "center",
  },
  badgeKicker: {
    color: "#fff",
    fontSize: 8.5,
    fontWeight: "800",
    letterSpacing: 1.2,
    opacity: 0.95,
  },
  badgeValue: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "900",
    marginTop: 1,
    letterSpacing: 0.3,
  },

  // Meter card
  meterCard: {
    marginTop: 14,
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 18,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  meterHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  meterKicker: {
    color: "#7a8a86",
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  meterTitle: {
    color: "#0f1f1c",
    fontSize: 16,
    fontWeight: "700",
    marginTop: 3,
  },
  scoreBubble: {
    flexDirection: "row",
    alignItems: "baseline",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    minWidth: 78,
    justifyContent: "center",
  },
  scoreBubbleNum: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  scoreBubbleSlash: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
    opacity: 0.85,
    marginLeft: 2,
  },

  meterTrackOuter: {
    height: 18,
    borderRadius: 12,
    backgroundColor: "#eef0ee",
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
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },

  meterScale: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  meterScaleText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
  },

  labelPill: {
    alignSelf: "center",
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 22,
    borderWidth: 1.2,
    marginTop: 14,
  },
  labelPillText: {
    fontSize: 12.5,
    fontWeight: "800",
    letterSpacing: 0.6,
  },

  // Pros / Cons row
  row2col: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  halfCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 14,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    minHeight: 100,
  },
  prosCard: { borderLeftWidth: 3, borderLeftColor: "#0f9d8a" },
  consCard: { borderLeftWidth: 3, borderLeftColor: "#c0392b" },
  halfHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  halfTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  halfEmpty: {
    fontSize: 12,
    color: "#a0a8a5",
  },
  bulletRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 4,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
  bulletText: {
    flex: 1,
    fontSize: 12,
    color: "#3a4a47",
    lineHeight: 17,
  },

  // Generic card
  card: {
    marginTop: 14,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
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
    letterSpacing: 0.2,
    flex: 1,
  },
  cardSubtle: {
    fontSize: 11,
    color: "#7a8a86",
    fontWeight: "600",
  },

  // nutrient tiles
  nutGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  tile: {
    width: "47%",
    backgroundColor: "#f5f9f8",
    borderRadius: 14,
    padding: 12,
  },
  tileIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  tileLabel: {
    fontSize: 11,
    color: "#7a8a86",
    fontWeight: "700",
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  tileValue: {
    fontSize: 15,
    fontWeight: "800",
    marginTop: 2,
    letterSpacing: -0.3,
  },

  // chips (ingredients)
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    backgroundColor: "#eef7f5",
    borderColor: "#d8ebe7",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  chipText: {
    fontSize: 11.5,
    color: "#0f1f1c",
    fontWeight: "600",
  },

  // advice
  adviceRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 5,
  },
  adviceText: {
    flex: 1,
    fontSize: 12.5,
    color: "#3a4a47",
    lineHeight: 18,
  },

  // fun fact
  factCard: {
    marginTop: 14,
    borderRadius: 18,
    overflow: "hidden",
    padding: 16,
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  factIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.22)",
    justifyContent: "center",
    alignItems: "center",
  },
  factKicker: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    opacity: 0.9,
  },
  factText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 19,
    marginTop: 4,
  },

  // buttons
  primaryBtn: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 28,
  },
  secondaryBtn: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 28,
    backgroundColor: "#0f9d8a",
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 14,
    letterSpacing: 0.3,
  },
});
