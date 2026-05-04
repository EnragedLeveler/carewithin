import type { EdibleProduct } from "@/data/edibleCatalog";
import type { HealthTag } from "@/utils/healthScore";
import type { HistoryItem } from "@/utils/storage";

function parseHealthyScore(scoreStr: string): number {
  const m = /^(\d+(\.\d+)?)/.exec(scoreStr.trim());
  if (m) return Math.min(10, Math.max(1, Math.round(Number(m[1]))));
  return 7;
}

function scorePackaged(product: EdibleProduct): number {
  const s =
    (product.sugar ?? 0) + (product.fat ?? 0) * 0.35 + (product.salt ?? 0) * 2.5;
  return Math.max(3, Math.min(7, Math.round(9 - s / 8)));
}

export function buildCatalogPickItem(
  product: EdibleProduct,
  choice: "eat" | "avoid",
): Omit<HistoryItem, "timestamp" | "consumed" | "consumedAt"> {
  const tag: HealthTag = choice === "eat" ? "EAT" : "AVOID";
  const baseScore =
    product.source === "healthy" && product.healthySnack
      ? parseHealthyScore(product.healthySnack.score)
      : scorePackaged(product);
  const score = choice === "eat" ? Math.max(baseScore, 7) : Math.min(baseScore, 4);

  const id = `catalog-${product.catalogId}-${Date.now()}`;

  return {
    id,
    name: product.name,
    score,
    tag,
    calories:
      product.source === "healthy" && product.healthySnack
        ? `${product.healthySnack.nutrition.calories} kcal / 100g`
        : "See label",
    image: "",
    matchedAllergens: [],
    origin: "catalog",
    catalogMeta: {
      source: product.source,
      catalogId: product.catalogId,
      listChoice: choice,
    },
  };
}
