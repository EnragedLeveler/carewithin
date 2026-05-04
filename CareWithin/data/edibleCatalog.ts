import { HEALTHY_SNACKS, type HealthySnack } from "@/data/healthySnacks";
import { indianSnacks } from "@/data/indianSnacks";

export type EdibleSource = "healthy" | "packaged";

export interface EdibleProduct {
  catalogId: string;
  name: string;
  source: EdibleSource;
  subtitle: string;
  healthySnack?: HealthySnack;
  /** Approx. macros per 100g for packaged items (from catalog) */
  sugar?: number;
  fat?: number;
  salt?: number;
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const healthyProducts: EdibleProduct[] = HEALTHY_SNACKS.map((s) => ({
  catalogId: `healthy:${s.id}`,
  name: s.name,
  source: "healthy" as const,
  subtitle: s.shortDesc,
  caloriesPer100g: s.nutrition.calories,
  healthySnack: s,
}));

const packagedProducts: EdibleProduct[] = indianSnacks.map((row) => {
  const id = `packaged:${slug(row.name)}`;
  return {
    catalogId: id,
    name: row.name,
    source: "packaged",
    subtitle: "Packaged snack — sugar / fat / salt (approx. per 100g)",
    sugar: row.sugar,
    fat: row.fat,
    salt: row.salt,
  };
});

export const EDIBLE_CATALOG: EdibleProduct[] = [
  ...healthyProducts,
  ...packagedProducts,
];

export function searchEdibleProducts(query: string): EdibleProduct[] {
  const q = query.trim().toLowerCase();
  if (q.length < 1) return [];
  return EDIBLE_CATALOG.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.subtitle.toLowerCase().includes(q),
  ).slice(0, 12);
}
