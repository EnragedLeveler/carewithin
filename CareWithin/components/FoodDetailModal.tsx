import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Image } from "expo-image";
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

import type { HealthySnack } from "@/data/healthySnacks";

interface FoodDetailModalProps {
  snack: HealthySnack | null;
  visible: boolean;
  onClose: () => void;
}

const { height: SCREEN_H } = Dimensions.get("window");

export default function FoodDetailModal({
  snack,
  visible,
  onClose,
}: FoodDetailModalProps) {
  const scale = useRef(new Animated.Value(0.85)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          friction: 8,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scale.setValue(0.85);
      opacity.setValue(0);
    }
  }, [visible, scale, opacity]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(scale, {
        toValue: 0.9,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  };

  if (!snack) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <Animated.View style={[styles.fill, { opacity }]}>
        {/* Blurred backdrop — tap outside to dismiss */}
        <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill}>
          <Pressable style={styles.fill} onPress={handleClose} />
        </BlurView>

        {/* Card */}
        <View style={styles.centerWrap} pointerEvents="box-none">
          <Animated.View
            style={[styles.card, { transform: [{ scale }] }]}
            pointerEvents="box-none"
          >
            <Pressable style={styles.closeBtn} onPress={handleClose}>
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              {/* Hero image */}
              <View style={styles.heroWrap}>
                <Image
                  source={snack.image}
                  style={styles.hero}
                  contentFit="cover"
                  transition={250}
                />
                <View
                  style={[styles.scorePill, { backgroundColor: snack.accent }]}
                >
                  <Ionicons name="leaf" size={12} color="#fff" />
                  <Text style={styles.scoreText}>{snack.score}</Text>
                </View>
              </View>

              <View style={styles.body}>
                <Text style={styles.name}>{snack.name}</Text>
                <Text style={styles.desc}>{snack.shortDesc}</Text>

                {/* Best Source Of */}
                <Section title="Best source of" accent={snack.accent}>
                  <View style={styles.chipRow}>
                    {snack.bestSourceOf.map((s) => (
                      <View
                        key={s}
                        style={[
                          styles.chip,
                          { backgroundColor: snack.accent + "1a" },
                        ]}
                      >
                        <Text
                          style={[styles.chipText, { color: snack.accent }]}
                        >
                          {s}
                        </Text>
                      </View>
                    ))}
                  </View>
                </Section>

                {/* Nutrition grid */}
                <Section title="Nutrition (per 100 g)" accent={snack.accent}>
                  <View style={styles.nutritionGrid}>
                    <NutritionCell
                      label="Calories"
                      value={`${snack.nutrition.calories}`}
                      unit="kcal"
                    />
                    <NutritionCell
                      label="Protein"
                      value={`${snack.nutrition.protein}`}
                      unit="g"
                    />
                    <NutritionCell
                      label="Carbs"
                      value={`${snack.nutrition.carbs}`}
                      unit="g"
                    />
                    <NutritionCell
                      label="Fat"
                      value={`${snack.nutrition.fat}`}
                      unit="g"
                    />
                    <NutritionCell
                      label="Fiber"
                      value={`${snack.nutrition.fiber}`}
                      unit="g"
                    />
                  </View>
                </Section>

                {/* Prescription */}
                <Section title="How much, how often" accent={snack.accent}>
                  <View
                    style={[
                      styles.prescriptionBox,
                      { borderLeftColor: snack.accent },
                    ]}
                  >
                    <Ionicons
                      name="time-outline"
                      size={16}
                      color={snack.accent}
                    />
                    <Text style={styles.prescriptionText}>
                      {snack.prescription}
                    </Text>
                  </View>
                </Section>

                {/* Good for */}
                <Section title="Good for" accent={snack.accent}>
                  {snack.goodFor.map((g) => (
                    <View key={g} style={styles.bulletRow}>
                      <Ionicons
                        name="checkmark-circle"
                        size={14}
                        color={snack.accent}
                      />
                      <Text style={styles.bulletText}>{g}</Text>
                    </View>
                  ))}
                </Section>

                {/* Watch out */}
                {snack.watchOut && (
                  <View style={styles.warnBox}>
                    <Ionicons name="alert-circle" size={16} color="#e67e22" />
                    <Text style={styles.warnText}>{snack.watchOut}</Text>
                  </View>
                )}
              </View>
            </ScrollView>
          </Animated.View>
        </View>
      </Animated.View>
    </Modal>
  );
}

function Section({
  title,
  accent,
  children,
}: {
  title: string;
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: accent }]}>
        {title.toUpperCase()}
      </Text>
      {children}
    </View>
  );
}

function NutritionCell({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit: string;
}) {
  return (
    <View style={styles.nCell}>
      <Text style={styles.nValue}>
        {value}
        <Text style={styles.nUnit}> {unit}</Text>
      </Text>
      <Text style={styles.nLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centerWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    padding: 18,
  },
  card: {
    width: "100%",
    maxHeight: SCREEN_H * 0.82,
    backgroundColor: "#fff",
    borderRadius: 24,
    overflow: "hidden",
    elevation: 14,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  closeBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  heroWrap: {
    width: "100%",
    height: 200,
    position: "relative",
  },
  hero: {
    width: "100%",
    height: "100%",
  },
  scorePill: {
    position: "absolute",
    bottom: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  scoreText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  body: {
    padding: 18,
  },
  name: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1a1a1a",
  },
  desc: {
    fontSize: 13,
    color: "#666",
    marginTop: 4,
    lineHeight: 18,
  },
  section: {
    marginTop: 16,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  chipText: {
    fontSize: 11,
    fontWeight: "600",
  },
  nutritionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  nCell: {
    flexBasis: "31%",
    flexGrow: 1,
    backgroundColor: "#f5f7f6",
    padding: 10,
    borderRadius: 10,
  },
  nValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  nUnit: {
    fontSize: 10,
    fontWeight: "500",
    color: "#888",
  },
  nLabel: {
    fontSize: 10,
    color: "#777",
    marginTop: 2,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  prescriptionBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fafbfa",
    padding: 12,
    borderRadius: 10,
    borderLeftWidth: 3,
  },
  prescriptionText: {
    fontSize: 13,
    color: "#444",
    flex: 1,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  bulletText: {
    fontSize: 13,
    color: "#555",
  },
  warnBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
    padding: 12,
    backgroundColor: "#fff4e6",
    borderRadius: 10,
  },
  warnText: {
    fontSize: 12,
    color: "#a65b1d",
    flex: 1,
    lineHeight: 16,
  },
});
