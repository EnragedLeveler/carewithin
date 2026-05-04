import {
  searchWholeFoodCatalog,
  type WholeFoodEntry,
} from "@/data/wholeFoodsCatalog";
import type { OffProduct } from "@/utils/openFoodFacts";
import { searchOpenFoodFacts } from "@/utils/openFoodFacts";
import {
  fruityviceToOffProduct,
  searchFruityviceFruits,
} from "@/utils/fruityviceSearch";

export type UnifiedFoodSource = "fruityvice" | "wholefood" | "off";

export interface UnifiedFoodHit {
  key: string;
  source: UnifiedFoodSource;
  title: string;
  subtitle: string;
  offProduct: OffProduct;
  barcode: string;
}

function wholeFoodToOffProduct(row: WholeFoodEntry): OffProduct {
  return {
    code: `wholefood-${row.slug}`,
    product_name: row.displayName,
    brands: "CareWithin whole-food reference",
    ingredients_text: row.ingredientsText,
    categories_tags: ["en:fresh-fruits", "en:fresh-vegetables"],
    nova_group: 1,
    nutriments: row.nutriments,
  };
}

export async function searchUnifiedFoods(
  query: string,
  options?: { signal?: AbortSignal },
): Promise<{ hits: UnifiedFoodHit[] }> {
  const q = query.trim();
  if (q.length < 2) return { hits: [] };

  const signal = options?.signal;

  const [fruits, wholeRows, offHits] = await Promise.all([
    searchFruityviceFruits(q, signal),
    Promise.resolve(searchWholeFoodCatalog(q)),
    searchOpenFoodFacts(q, { pageSize: 10, signal }).catch(() => [] as OffProduct[]),
  ]);

  const hits: UnifiedFoodHit[] = [];
  const titleSeen = new Set<string>();

  const pushHit = (h: UnifiedFoodHit) => {
    const k = h.title.trim().toLowerCase();
    if (titleSeen.has(k)) return;
    titleSeen.add(k);
    hits.push(h);
  };

  for (const f of fruits) {
    const off = fruityviceToOffProduct(f);
    pushHit({
      key: `fv-${f.id}`,
      source: "fruityvice",
      title: f.name,
      subtitle: `${f.family} · Fruityvice fruit data`,
      offProduct: off,
      barcode: String(off.code),
    });
  }

  for (const row of wholeRows) {
    if (
      fruits.some((x) =>
        row.displayName.toLowerCase().includes(x.name.toLowerCase()),
      )
    ) {
      continue;
    }
    const off = wholeFoodToOffProduct(row);
    pushHit({
      key: `wf-${row.slug}`,
      source: "wholefood",
      title: row.displayName,
      subtitle: "Whole / minimally processed · reference values",
      offProduct: off,
      barcode: String(off.code),
    });
  }

  for (const o of offHits) {
    const code = String(o.code ?? "").trim();
    if (!code) continue;
    const name = (o.product_name ?? "Product").trim();
    const brand = (o.brands ?? "").split(",")[0].trim();
    pushHit({
      key: `off-${code}`,
      source: "off",
      title: name,
      subtitle: brand ? `${brand} · Open Food Facts` : "Open Food Facts (packaged)",
      offProduct: o,
      barcode: code,
    });
  }

  return { hits };
}
