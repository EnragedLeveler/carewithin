import type { ImageSourcePropType } from "react-native";

export interface SnackNutrition {
  calories: number; // per 100g
  protein: number; // g
  carbs: number; // g
  fat: number; // g
  fiber: number; // g
}

export interface HealthySnack {
  id: string;
  name: string;
  emoji: string;
  score: string; // e.g. "9.1/10"
  shortDesc: string; // tagline
  bestSourceOf: string[];
  prescription: string; // recommended consumption
  nutrition: SnackNutrition;
  goodFor: string[]; // what it helps with
  watchOut?: string; // optional caveat
  image: ImageSourcePropType;
  accent: string; // theme color used for chips & header
}

export const HEALTHY_SNACKS: HealthySnack[] = [
  {
    id: "makhana",
    name: "Makhana",
    emoji: "🌸",
    score: "9.1/10",
    shortDesc: "Light, low-calorie & high in plant protein",
    bestSourceOf: ["Magnesium", "Plant Protein", "Antioxidants"],
    prescription: "1 cup (≈30 g) roasted, 4–5 days a week",
    nutrition: {
      calories: 347,
      protein: 9.7,
      carbs: 76.9,
      fat: 0.1,
      fiber: 14.5,
    },
    goodFor: [
      "Weight management",
      "Heart health",
      "Stable blood sugar",
    ],
    image: require("@/assets/images/foods/makhana.png"),
    accent: "#9b87f5",
  },
  {
    id: "chana",
    name: "Roasted Chana",
    emoji: "🫘",
    score: "8.9/10",
    shortDesc: "Fiber-packed, keeps you full for hours",
    bestSourceOf: ["Iron", "Plant Protein", "Fiber"],
    prescription: "1 small bowl (≈40 g) as a midday snack",
    nutrition: {
      calories: 364,
      protein: 19,
      carbs: 61,
      fat: 6,
      fiber: 17,
    },
    goodFor: [
      "Sustained energy",
      "Better digestion",
      "Curbing junk cravings",
    ],
    watchOut: "Drink water alongside — high fiber can cause bloating in excess.",
    image: require("@/assets/images/foods/chana.png"),
    accent: "#e29742",
  },
  {
    id: "sprouts",
    name: "Sprouts Mix",
    emoji: "🌱",
    score: "9.3/10",
    shortDesc: "Live enzymes & complete plant protein",
    bestSourceOf: ["Vitamin C", "Folate", "Plant Protein"],
    prescription: "½ cup (≈50 g) raw or lightly steamed, daily",
    nutrition: {
      calories: 110,
      protein: 9,
      carbs: 19,
      fat: 0.7,
      fiber: 7,
    },
    goodFor: [
      "Immunity",
      "Skin & hair",
      "Muscle recovery",
    ],
    watchOut: "Always wash thoroughly; lightly steam if you have a sensitive gut.",
    image: require("@/assets/images/foods/sprouts.png"),
    accent: "#27ae60",
  },
  {
    id: "dhokla",
    name: "Khaman Dhokla",
    emoji: "🟨",
    score: "8.4/10",
    shortDesc: "Steamed, fermented & gentle on the gut",
    bestSourceOf: ["Probiotics", "Plant Protein", "B Vitamins"],
    prescription: "3–4 pieces (≈80 g) as breakfast or evening snack",
    nutrition: {
      calories: 160,
      protein: 6,
      carbs: 22,
      fat: 5,
      fiber: 3,
    },
    goodFor: [
      "Gut health",
      "Easy digestion",
      "Low-oil snacking",
    ],
    watchOut: "Skip the sugary tempering if managing blood sugar.",
    image: require("@/assets/images/foods/dhokla.png"),
    accent: "#f4b400",
  },
  {
    id: "idli",
    name: "Idli",
    emoji: "⚪",
    score: "9.0/10",
    shortDesc: "Steamed, fermented & easy to digest",
    bestSourceOf: ["Probiotics", "Slow Carbs", "Plant Protein"],
    prescription: "2–3 idlis with sambar for a balanced meal",
    nutrition: {
      calories: 130,
      protein: 4,
      carbs: 27,
      fat: 0.4,
      fiber: 1.5,
    },
    goodFor: [
      "Gut health",
      "Steady energy",
      "Light dinners",
    ],
    image: require("@/assets/images/foods/idli.png"),
    accent: "#3a86ff",
  },
  {
    id: "khakhra",
    name: "Khakhra",
    emoji: "🟤",
    score: "8.0/10",
    shortDesc: "Crispy whole-wheat flatbread, baked not fried",
    bestSourceOf: ["Complex Carbs", "Iron", "Fiber"],
    prescription: "1–2 pieces (≈25 g) with chai or chutney",
    nutrition: {
      calories: 380,
      protein: 11,
      carbs: 65,
      fat: 8,
      fiber: 9,
    },
    goodFor: [
      "Travel snacking",
      "Light hunger",
      "Low-oil munching",
    ],
    watchOut: "Pick whole-wheat / multigrain variants over maida (refined flour).",
    image: require("@/assets/images/foods/khakhra.png"),
    accent: "#c0673d",
  },
];
