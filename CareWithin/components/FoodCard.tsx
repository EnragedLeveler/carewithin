import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { HealthySnack } from "@/data/healthySnacks";

interface FoodCardProps {
  snack: HealthySnack;
  onPress: () => void;
}

export default function FoodCard({ snack, onPress }: FoodCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.imageWrap}>
        <Image
          source={snack.image}
          style={styles.image}
          contentFit="cover"
          transition={200}
        />
        <View style={[styles.scorePill, { backgroundColor: snack.accent }]}>
          <Text style={styles.scoreText}>{snack.score}</Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {snack.name}
        </Text>
        <Text style={styles.desc} numberOfLines={2}>
          {snack.shortDesc}
        </Text>

        <View style={styles.tagRow}>
          {snack.bestSourceOf.slice(0, 2).map((s) => (
            <View
              key={s}
              style={[styles.tag, { backgroundColor: snack.accent + "20" }]}
            >
              <Text style={[styles.tagText, { color: snack.accent }]}>{s}</Text>
            </View>
          ))}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "48%",
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 14,
    overflow: "hidden",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
  imageWrap: {
    width: "100%",
    height: 110,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  scorePill: {
    position: "absolute",
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  scoreText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  body: {
    padding: 10,
  },
  name: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  desc: {
    fontSize: 11,
    color: "#777",
    marginTop: 3,
    lineHeight: 14,
  },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 8,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  tagText: {
    fontSize: 9.5,
    fontWeight: "600",
  },
});
