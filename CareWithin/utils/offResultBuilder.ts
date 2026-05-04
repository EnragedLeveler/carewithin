import { analyzeProduct } from "@/utils/healthScore";
import { detectAllergens, type HistoryItem } from "@/utils/storage";

import type { OffProduct } from "@/utils/openFoodFacts";

export type OffRouterParams = {
  pathname: "/result";
  params: {
    id: string;
    name: string;
    calories: string;
    score: string;
    tag: string;
    label: string;
    image: string;
    ingredients: string;
    allergens: string;
    extras: string;
  };
};

/**
 * Same pipeline as barcode scan: health analysis, history snapshot, result route params.
 */
export function buildOffProductResult(
  product: OffProduct,
  barcode: string,
  userAllergies: string[],
): {
  navigate: OffRouterParams;
  savePayload: Omit<HistoryItem, "timestamp" | "consumed" | "consumedAt">;
} {
  const name = product.product_name || "Unknown Product";
  const brand = (product.brands || "").split(",")[0].trim();
  const image =
    product.image_front_url ||
    product.image_url ||
    "https://via.placeholder.com/150";

  const ingredients =
    product.ingredients_text_en ||
    product.ingredients_text ||
    "No ingredients available";

  const analysis = analyzeProduct(product);
  const r = analysis.resolved;
  const calories: number | string =
    r.energy > 0 ? Math.round(r.energy) : "N/A";

  const matchedAllergens = detectAllergens(ingredients, userAllergies);

  const details = {
    brand,
    servingSize: product.serving_size || "",
    quantity: product.quantity || "",
    ingredients,
    label: analysis.label,
    nutriscoreGrade: analysis.nutriscoreGrade ?? null,
    novaGroup: analysis.novaGroup ?? null,
    additivesCount: analysis.additivesCount,
    nutrients: {
      energy: r.energy,
      sugar: r.sugar,
      salt: r.salt,
      fat: r.fat,
      saturatedFat: r.saturatedFat,
      fiber: r.fiber,
      protein: r.protein,
      carbs: r.carbs,
    },
    pros: analysis.pros,
    cons: analysis.cons,
    advice: analysis.advice,
  };

  const extras = details;

  const savePayload: Omit<
    HistoryItem,
    "timestamp" | "consumed" | "consumedAt"
  > = {
    id: barcode,
    name,
    calories,
    score: analysis.score,
    tag: analysis.tag,
    image,
    matchedAllergens,
    details,
    origin: "scan",
  };

  return {
    navigate: {
      pathname: "/result",
      params: {
        id: barcode,
        name,
        calories: String(calories),
        score: analysis.score.toString(),
        tag: analysis.tag,
        label: analysis.label,
        image,
        ingredients,
        allergens: matchedAllergens.join(","),
        extras: JSON.stringify(extras),
      },
    },
    savePayload,
  };
}
