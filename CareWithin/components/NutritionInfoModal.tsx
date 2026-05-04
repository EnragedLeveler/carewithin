import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export interface NutritionTopic {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
  title: string;
  headline: string; // e.g. "Max 25 g per day"
  body: string;
  bullets: string[];
}

export const NUTRITION_TOPICS: NutritionTopic[] = [
  {
    id: "sugar",
    icon: "ice-cream",
    accent: "#e74c3c",
    title: "Daily Sugar Limit",
    headline: "≤ 25 g of added sugar / day",
    body: "The WHO recommends keeping added sugars under 10% of total daily energy — and ideally under 5% (~25 g, or 6 teaspoons) for adults.",
    bullets: [
      "1 can of cola ≈ 35 g of added sugar",
      "Read labels — sugars hide as syrup, dextrose, fructose",
      "Whole-fruit sugar doesn't count toward this limit",
    ],
  },
  {
    id: "salt",
    icon: "water",
    accent: "#3a86ff",
    title: "Daily Salt Limit",
    headline: "≤ 5 g of salt / day",
    body: "That's about 1 teaspoon. Going higher is strongly linked to high blood pressure and heart disease.",
    bullets: [
      "Most salt comes from packaged & restaurant food, not the shaker",
      "Look for `sodium ≤ 0.4 g per 100 g` for low-salt products",
      "Pickles, papads & sauces stack up fast — portion small",
    ],
  },
  {
    id: "calories",
    icon: "flame",
    accent: "#f39c12",
    title: "Daily Calories",
    headline: "≈ 2000–2500 kcal / day",
    body: "A general adult range. Your true number depends on age, activity & goals. Apps that count calories are useful, but quality matters as much as quantity.",
    bullets: [
      "Plate rule: ½ veggies, ¼ protein, ¼ whole grains",
      "Liquid calories (juices, sodas, lattes) sneak up the fastest",
      "Move daily — even 7,000 steps shifts the maintenance line",
    ],
  },
  {
    id: "fiber",
    icon: "leaf",
    accent: "#27ae60",
    title: "Fiber Goal",
    headline: "25–30 g of fiber / day",
    body: "Fiber feeds your gut bacteria, steadies blood sugar and keeps you full. Most adults eat about half of the daily target.",
    bullets: [
      "Whole grains, lentils, fruits, vegetables, nuts & seeds",
      "Increase gradually + drink water to avoid bloating",
      "Aim for 5+ different plants a day for a varied gut microbiome",
    ],
  },
];

interface NutritionInfoModalProps {
  topic: NutritionTopic | null;
  visible: boolean;
  onClose: () => void;
}

export default function NutritionInfoModal({
  topic,
  visible,
  onClose,
}: NutritionInfoModalProps) {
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

  if (!topic) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <Animated.View style={[styles.fill, { opacity }]}>
        <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill}>
          <Pressable style={styles.fill} onPress={handleClose} />
        </BlurView>

        <View style={styles.centerWrap} pointerEvents="box-none">
          <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
            <View style={[styles.header, { backgroundColor: topic.accent }]}>
              <Ionicons name={topic.icon} size={26} color="#fff" />
              <Pressable style={styles.closeBtn} onPress={handleClose}>
                <Ionicons name="close" size={18} color="#fff" />
              </Pressable>
            </View>

            <View style={styles.body}>
              <Text style={styles.title}>{topic.title}</Text>
              <Text style={[styles.headline, { color: topic.accent }]}>
                {topic.headline}
              </Text>
              <Text style={styles.bodyText}>{topic.body}</Text>

              <View style={styles.divider} />

              {topic.bullets.map((b) => (
                <View key={b} style={styles.bulletRow}>
                  <View
                    style={[styles.bulletDot, { backgroundColor: topic.accent }]}
                  />
                  <Text style={styles.bulletText}>{b}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centerWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    padding: 22,
  },
  card: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 22,
    overflow: "hidden",
    elevation: 14,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  body: {
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1a1a1a",
  },
  headline: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 4,
  },
  bodyText: {
    fontSize: 13,
    color: "#555",
    lineHeight: 19,
    marginTop: 10,
  },
  divider: {
    height: 1,
    backgroundColor: "#eee",
    marginVertical: 16,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 5,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    color: "#444",
    lineHeight: 19,
  },
});
