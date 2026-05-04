import type { ScorableProduct } from "@/utils/healthScore";

/** Fields we request from Open Food Facts (smaller payload). */
export const OFF_FIELDS = [
  "product_name",
  "brands",
  "code",
  "image_front_url",
  "image_url",
  "ingredients_text",
  "ingredients_text_en",
  "serving_size",
  "quantity",
  "nutriments",
  "nutriscore_grade",
  "nutriscore_score",
  "nova_group",
  "additives_n",
  "additives_tags",
  "categories_tags",
  "ingredients_analysis_tags",
  "labels_tags",
  "allergens_tags",
].join(",");

export interface OffProduct extends ScorableProduct {
  code?: string;
  product_name?: string;
  brands?: string;
  image_front_url?: string;
  image_url?: string;
  ingredients_text?: string;
  ingredients_text_en?: string;
  serving_size?: string;
  quantity?: string;
  allergens_tags?: string[];
}

export async function fetchProductByBarcode(
  barcode: string,
  signal?: AbortSignal,
): Promise<OffProduct | null> {
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${OFF_FIELDS}`,
      { signal },
    );
    const json = await res.json();
    if (json?.status === 1 && json.product) return json.product as OffProduct;
  } catch {
    // fall through
  }

  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v0/product/${encodeURIComponent(barcode)}.json`,
      { signal },
    );
    const json = await res.json();
    if (json?.status === 1 && json.product) return json.product as OffProduct;
  } catch {
    // fall through
  }

  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
        barcode,
      )}&search_simple=1&action=process&json=1&page_size=1`,
      { signal },
    );
    const json = await res.json();
    if (Array.isArray(json?.products) && json.products.length > 0) {
      return json.products[0] as OffProduct;
    }
  } catch {
    // give up
  }

  return null;
}

/**
 * Text search on the global Open Food Facts database (internet).
 * Returns lightweight hits; call `fetchProductByBarcode(code)` for full nutriments.
 */
export async function searchOpenFoodFacts(
  query: string,
  options?: { pageSize?: number; signal?: AbortSignal },
): Promise<OffProduct[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const pageSize = Math.min(20, Math.max(1, options?.pageSize ?? 12));
  const url =
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
      q,
    )}&search_simple=1&action=process&json=1&page_size=${pageSize}`;
  const res = await fetch(url, { signal: options?.signal });
  if (!res.ok) return [];
  const json = await res.json();
  const products = json?.products;
  if (!Array.isArray(products)) return [];
  return products.filter(
    (p): p is OffProduct =>
      !!p && typeof p === "object" && String((p as OffProduct).code ?? "").length > 0,
  );
}
