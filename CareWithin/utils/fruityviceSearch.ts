import type { OffProduct } from "@/utils/openFoodFacts";

interface FruityviceNutritions {
  carbohydrates: number;
  protein: number;
  fat: number;
  calories: number;
  sugar: number;
}

export interface FruityviceFruit {
  name: string;
  id: number;
  family: string;
  order: string;
  genus: string;
  nutritions: FruityviceNutritions;
}

let fruitCache: FruityviceFruit[] | null = null;
let cacheFetchedAt = 0;
const CACHE_MS = 1000 * 60 * 60 * 6;

async function loadAllFruits(signal?: AbortSignal): Promise<FruityviceFruit[]> {
  if (fruitCache && Date.now() - cacheFetchedAt < CACHE_MS) {
    return fruitCache;
  }
  const res = await fetch("https://www.fruityvice.com/api/fruit/all", {
    signal,
  });
  if (!res.ok) throw new Error("Fruityvice unavailable");
  const data = (await res.json()) as unknown;
  const list = Array.isArray(data) ? data : [];
  fruitCache = list as FruityviceFruit[];
  cacheFetchedAt = Date.now();
  return fruitCache;
}

/** Map Fruityvice entry to an Open-Facts-shaped product for shared analysis / result screen. */
export function fruityviceToOffProduct(f: FruityviceFruit): OffProduct {
  const n =
    f.nutritions ??
    (f as unknown as { nutrition?: FruityviceNutritions }).nutrition;
  if (!n || typeof n.calories !== "number") {
    return {
      code: `fruityvice-${f.id}`,
      product_name: f.name,
      brands: "Fruityvice",
      ingredients_text: `${f.name} (fruit).`,
      categories_tags: ["en:fresh-fruits"],
      nova_group: 1,
      nutriments: {
        energy_kcal_100g: 60,
        sugars_100g: 10,
        fat_100g: 0.2,
        proteins_100g: 1,
        carbohydrates_100g: 15,
        salt_100g: 0.002,
        fiber_100g: 2,
        "saturated-fat_100g": 0.05,
      },
    };
  }
  const fiberGuess = Math.min(
    12,
    Math.max(0.3, (n.carbohydrates - n.sugar) * 0.12 + 0.8),
  );
  return {
    code: `fruityvice-${f.id}`,
    product_name: f.name,
    brands: "Fruityvice (fruit reference)",
    ingredients_text: `${f.name} (typical raw fruit; approximate per 100g from Fruityvice).`,
    categories_tags: ["en:fresh-fruits"],
    nova_group: 1,
    nutriments: {
      energy_kcal_100g: n.calories,
      sugars_100g: n.sugar,
      fat_100g: n.fat,
      proteins_100g: n.protein,
      carbohydrates_100g: n.carbohydrates,
      salt_100g: 0.002,
      fiber_100g: fiberGuess,
      "saturated-fat_100g": Math.min(n.fat, Math.max(0.05, n.fat * 0.35)),
    },
  };
}

export async function searchFruityviceFruits(
  query: string,
  signal?: AbortSignal,
): Promise<FruityviceFruit[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  try {
    const all = await loadAllFruits(signal);
    return all
      .filter((f) => {
        const name = f.name.toLowerCase();
        const fam = (f.family ?? "").toLowerCase();
        return name.includes(q) || fam.includes(q) || q.includes(name);
      })
      .slice(0, 10);
  } catch {
    return [];
  }
}
