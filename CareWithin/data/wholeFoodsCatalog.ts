/**
 * Curated whole / minimally processed foods (approx. per 100g).
 * Used when Open Food Facts (packaged-first) has no hit — e.g. avocado, kale.
 */
export interface WholeFoodEntry {
  slug: string;
  /** Lowercase tokens matched against user query */
  searchTerms: string[];
  displayName: string;
  /** Plain-language ingredients line */
  ingredientsText: string;
  nutriments: {
    energy_kcal_100g: number;
    sugars_100g: number;
    fat_100g: number;
    proteins_100g: number;
    carbohydrates_100g: number;
    fiber_100g: number;
    salt_100g: number;
    "saturated-fat_100g": number;
  };
}

export const WHOLE_FOODS: WholeFoodEntry[] = [
  {
    slug: "banana",
    searchTerms: ["banana", "bananas", "plantain"],
    displayName: "Banana (fresh)",
    ingredientsText: "Banana (fresh, raw).",
    nutriments: {
      energy_kcal_100g: 89,
      sugars_100g: 12,
      fat_100g: 0.3,
      proteins_100g: 1.1,
      carbohydrates_100g: 23,
      fiber_100g: 2.6,
      salt_100g: 0.001,
      "saturated-fat_100g": 0.1,
    },
  },
  {
    slug: "avocado",
    searchTerms: ["avocado", "avocados", "guacamole"],
    displayName: "Avocado (fresh)",
    ingredientsText: "Avocado (fresh, raw).",
    nutriments: {
      energy_kcal_100g: 160,
      sugars_100g: 0.7,
      fat_100g: 15,
      proteins_100g: 2,
      carbohydrates_100g: 9,
      fiber_100g: 7,
      salt_100g: 0.007,
      "saturated-fat_100g": 2.1,
    },
  },
  {
    slug: "apple",
    searchTerms: ["apple", "apples"],
    displayName: "Apple (fresh)",
    ingredientsText: "Apple (fresh, raw, with skin).",
    nutriments: {
      energy_kcal_100g: 52,
      sugars_100g: 10,
      fat_100g: 0.2,
      proteins_100g: 0.3,
      carbohydrates_100g: 14,
      fiber_100g: 2.4,
      salt_100g: 0.001,
      "saturated-fat_100g": 0.03,
    },
  },
  {
    slug: "spinach",
    searchTerms: ["spinach", "baby spinach"],
    displayName: "Spinach (fresh)",
    ingredientsText: "Spinach (fresh, raw).",
    nutriments: {
      energy_kcal_100g: 23,
      sugars_100g: 0.4,
      fat_100g: 0.4,
      proteins_100g: 2.9,
      carbohydrates_100g: 3.6,
      fiber_100g: 2.2,
      salt_100g: 0.07,
      "saturated-fat_100g": 0.06,
    },
  },
  {
    slug: "broccoli",
    searchTerms: ["broccoli"],
    displayName: "Broccoli (fresh)",
    ingredientsText: "Broccoli (fresh, raw).",
    nutriments: {
      energy_kcal_100g: 34,
      sugars_100g: 1.7,
      fat_100g: 0.4,
      proteins_100g: 2.8,
      carbohydrates_100g: 7,
      fiber_100g: 2.6,
      salt_100g: 0.03,
      "saturated-fat_100g": 0.06,
    },
  },
  {
    slug: "sweet-potato",
    searchTerms: ["sweet potato", "yam"],
    displayName: "Sweet potato (baked)",
    ingredientsText: "Sweet potato (cooked without salt).",
    nutriments: {
      energy_kcal_100g: 90,
      sugars_100g: 6,
      fat_100g: 0.2,
      proteins_100g: 2,
      carbohydrates_100g: 21,
      fiber_100g: 3.3,
      salt_100g: 0.04,
      "saturated-fat_100g": 0.05,
    },
  },
  {
    slug: "oats",
    searchTerms: ["oat", "oats", "oatmeal", "rolled oats"],
    displayName: "Oats (dry rolled)",
    ingredientsText: "Whole grain oats.",
    nutriments: {
      energy_kcal_100g: 389,
      sugars_100g: 1,
      fat_100g: 7,
      proteins_100g: 17,
      carbohydrates_100g: 66,
      fiber_100g: 11,
      salt_100g: 0.002,
      "saturated-fat_100g": 1.3,
    },
  },
  {
    slug: "brown-rice",
    searchTerms: ["brown rice", "whole grain rice"],
    displayName: "Brown rice (cooked)",
    ingredientsText: "Brown rice (cooked, unsalted).",
    nutriments: {
      energy_kcal_100g: 112,
      sugars_100g: 0.4,
      fat_100g: 0.9,
      proteins_100g: 2.3,
      carbohydrates_100g: 24,
      fiber_100g: 1.8,
      salt_100g: 0.001,
      "saturated-fat_100g": 0.2,
    },
  },
  {
    slug: "egg",
    searchTerms: ["egg", "eggs", "boiled egg"],
    displayName: "Egg (whole, boiled)",
    ingredientsText: "Chicken egg (whole, boiled).",
    nutriments: {
      energy_kcal_100g: 155,
      sugars_100g: 1.1,
      fat_100g: 11,
      proteins_100g: 13,
      carbohydrates_100g: 1.1,
      fiber_100g: 0,
      salt_100g: 0.12,
      "saturated-fat_100g": 3.3,
    },
  },
  {
    slug: "salmon",
    searchTerms: ["salmon", "atlantic salmon"],
    displayName: "Salmon (cooked)",
    ingredientsText: "Atlantic salmon (cooked, dry heat).",
    nutriments: {
      energy_kcal_100g: 206,
      sugars_100g: 0,
      fat_100g: 12,
      proteins_100g: 22,
      carbohydrates_100g: 0,
      fiber_100g: 0,
      salt_100g: 0.05,
      "saturated-fat_100g": 2.3,
    },
  },
  {
    slug: "lentils",
    searchTerms: ["lentil", "lentils", "dal", "dahl"],
    displayName: "Lentils (cooked)",
    ingredientsText: "Lentils (cooked, unsalted).",
    nutriments: {
      energy_kcal_100g: 116,
      sugars_100g: 2,
      fat_100g: 0.4,
      proteins_100g: 9,
      carbohydrates_100g: 20,
      fiber_100g: 8,
      salt_100g: 0.002,
      "saturated-fat_100g": 0.1,
    },
  },
  {
    slug: "chickpeas",
    searchTerms: ["chickpea", "chickpeas", "garbanzo"],
    displayName: "Chickpeas (cooked)",
    ingredientsText: "Chickpeas (garbanzo beans, cooked).",
    nutriments: {
      energy_kcal_100g: 164,
      sugars_100g: 4.8,
      fat_100g: 2.6,
      proteins_100g: 8.9,
      carbohydrates_100g: 27,
      fiber_100g: 8,
      salt_100g: 0.006,
      "saturated-fat_100g": 0.3,
    },
  },
];

export function searchWholeFoodCatalog(query: string): WholeFoodEntry[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  return WHOLE_FOODS.filter((row) =>
    row.searchTerms.some((t) => t.includes(q) || q.includes(t) || t.startsWith(q)),
  ).slice(0, 10);
}
