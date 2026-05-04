export type HealthTag = "EAT" | "LIMIT" | "AVOID";
export type HealthLabel = "HEALTHY" | "MODERATE" | "AVOID";

// ---------- Types ----------

// Index signature lets us read both `saturated-fat_100g` (OFF wire format)
// and the snake_case alternates without TypeScript fights.
export interface ScorableNutriments {
  energy_kcal_100g?: number;
  energy_100g?: number;
  sugars_100g?: number;
  carbohydrates_100g?: number;
  salt_100g?: number;
  sodium_100g?: number;
  fat_100g?: number;
  fiber_100g?: number;
  proteins_100g?: number;
  // dashed keys appear via index sig
  [key: string]: number | string | undefined;
}

export interface ScorableProduct {
  nutriments?: ScorableNutriments | null;
  nutriscore_grade?: string | null;
  nutriscore_score?: number | null;
  nova_group?: number | string | null;
  additives_n?: number | null;
  additives_tags?: string[] | null;
  categories_tags?: string[] | null;
  ingredients_analysis_tags?: string[] | null;
  product_name?: string | null;
}

export interface HealthAnalysis {
  score: number; // 1-10, integer
  tag: HealthTag;
  label: HealthLabel;
  color: string;
  pros: string[];
  cons: string[];
  advice: string[];
  nutriscoreGrade?: string;
  novaGroup?: number;
  additivesCount: number;
  // resolved per-100g values (with fallbacks) for UI display
  resolved: {
    energy: number;
    sugar: number;
    salt: number;
    fat: number;
    saturatedFat: number;
    fiber: number;
    protein: number;
    carbs: number;
  };
}

// ---------- Helpers ----------

function num(v: unknown): number {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? n : 0;
}

function readNutriments(n: ScorableNutriments | null | undefined) {
  const src = n ?? {};
  const energy =
    num(src.energy_kcal_100g) ||
    (num(src.energy_100g) ? num(src.energy_100g) / 4.184 : 0);
  const sugar = num(src.sugars_100g);
  const carbs = num(src.carbohydrates_100g);
  const salt =
    num(src.salt_100g) ||
    (num(src.sodium_100g) ? num(src.sodium_100g) * 2.5 : 0);
  const fat = num(src.fat_100g);
  const saturatedFat =
    num(src["saturated-fat_100g"]) || num(src.saturated_fat_100g);
  const fiber = num(src.fiber_100g);
  const protein = num(src.proteins_100g);
  return { energy, sugar, salt, fat, saturatedFat, fiber, protein, carbs };
}

// Common ultra-processed snack/drink tags from OFF.
const JUNK_REGEX =
  /en:(chips-and-fries|crisps|salty-snacks|appetizers|sodas|sugary-drinks|sugary-snacks|candies|confectioneries|sugary-confectioneries|biscuits-and-cakes|sweet-snacks|fries|fast-foods|instant-noodles|carbonated-drinks|chocolate-spreads|breakfast-cereals-with-added-sugar)/;

const CHIPS_REGEX = /en:(chips|crisps|potato-chips|salty-snacks|fried-snacks)/;
const SUGARY_DRINK_REGEX =
  /en:(sugary-drinks|sodas|carbonated-drinks|energy-drinks|fruit-drinks)/;

const HEALTHY_REGEX =
  /en:(fresh-fruits|fresh-vegetables|legumes|nuts|seeds|whole-grain|oats|plant-based-foods|dairies|fishes|seafood|yogurts|fermented-foods)/;

// ---------- Heuristic fallback (when Nutri-Score is missing) ----------

function heuristicScore(n: ScorableNutriments | null | undefined): number {
  const r = readNutriments(n);

  let score = 7;

  // Sugar (g/100g)
  if (r.sugar > 22.5) score -= 4;
  else if (r.sugar > 15) score -= 2.5;
  else if (r.sugar > 8) score -= 1;
  else if (r.sugar <= 5) score += 0.5;

  // Salt (g/100g)
  if (r.salt > 1.5) score -= 3;
  else if (r.salt > 0.8) score -= 1.5;
  else if (r.salt > 0.3) score -= 0.5;

  // Saturated fat
  if (r.saturatedFat > 5) score -= 2.5;
  else if (r.saturatedFat > 2.5) score -= 1;

  // Total fat
  if (r.fat > 30) score -= 2;
  else if (r.fat > 17.5) score -= 1;

  // Energy density
  if (r.energy >= 500) score -= 1.5;
  else if (r.energy >= 350) score -= 0.5;

  // Positive nutrients
  if (r.fiber >= 6) score += 1.5;
  else if (r.fiber >= 3) score += 0.5;
  if (r.protein >= 12) score += 1;
  else if (r.protein >= 6) score += 0.5;

  return score;
}

// ---------- Main analysis ----------

export function analyzeProduct(product: ScorableProduct | null | undefined): HealthAnalysis {
  const safe: ScorableProduct = product ?? {};
  const r = readNutriments(safe.nutriments);
  const grade = (safe.nutriscore_grade ?? "").toString().toLowerCase();
  const novaRaw = safe.nova_group;
  const nova =
    typeof novaRaw === "number"
      ? novaRaw
      : typeof novaRaw === "string"
        ? parseInt(novaRaw, 10)
        : NaN;
  const additives = num(safe.additives_n);
  const cats = (safe.categories_tags ?? []).join(",");
  const ingrTags = safe.ingredients_analysis_tags ?? [];

  // 1) Base score: prefer Nutri-Score grade (a-e) when available.
  let base: number;
  if (/^[abcde]$/.test(grade)) {
    const map: Record<string, number> = {
      a: 9.5,
      b: 7.5,
      c: 5.5,
      d: 3.5,
      e: 1.5,
    };
    base = map[grade];
  } else {
    base = heuristicScore(safe.nutriments);
  }

  // 2) NOVA (processing level) adjustment.
  if (nova === 4) base -= 1.8;
  else if (nova === 3) base -= 0.7;
  else if (nova === 1) base += 0.6;

  // 3) Additives.
  if (additives >= 8) base -= 1.5;
  else if (additives >= 5) base -= 1;
  else if (additives >= 3) base -= 0.5;

  // 4) Specific ingredient flags.
  const hasPalm = ingrTags.some(
    (t) => t === "en:palm-oil" || t === "en:palm-oil-content-unknown",
  );
  const palmFree = ingrTags.includes("en:palm-oil-free");
  if (hasPalm) base -= 0.5;
  if (palmFree) base += 0.2;

  // 5) Category caps — keep ultra-processed snacks honest.
  if (CHIPS_REGEX.test(cats)) base = Math.min(base, 4);
  if (SUGARY_DRINK_REGEX.test(cats)) base = Math.min(base, 3.5);
  if (JUNK_REGEX.test(cats)) base = Math.min(base, 5);
  if (HEALTHY_REGEX.test(cats)) base += 0.4;

  const score = Math.max(1, Math.min(10, Math.round(base)));

  // 6) Build pros / cons / advice from concrete numbers.
  const pros: string[] = [];
  const cons: string[] = [];
  const advice: string[] = [];

  // Sugar
  if (r.sugar >= 22.5) cons.push(`Very high sugar (${r.sugar.toFixed(1)} g / 100g)`);
  else if (r.sugar >= 15) cons.push(`High sugar (${r.sugar.toFixed(1)} g / 100g)`);
  else if (r.sugar > 0 && r.sugar <= 5) pros.push(`Low sugar (${r.sugar.toFixed(1)} g / 100g)`);

  // Salt
  if (r.salt >= 1.5) cons.push(`Very high salt (${r.salt.toFixed(2)} g / 100g)`);
  else if (r.salt >= 0.8) cons.push(`High salt (${r.salt.toFixed(2)} g / 100g)`);
  else if (r.salt > 0 && r.salt <= 0.3) pros.push(`Low salt (${r.salt.toFixed(2)} g / 100g)`);

  // Saturated fat
  if (r.saturatedFat >= 5)
    cons.push(`High saturated fat (${r.saturatedFat.toFixed(1)} g / 100g)`);
  else if (r.saturatedFat > 0 && r.saturatedFat <= 1.5)
    pros.push(`Low saturated fat (${r.saturatedFat.toFixed(1)} g)`);

  // Total fat
  if (r.fat >= 30) cons.push(`Very high overall fat (${r.fat.toFixed(1)} g / 100g)`);
  else if (r.fat >= 17.5) cons.push(`High overall fat (${r.fat.toFixed(1)} g / 100g)`);

  // Energy density
  if (r.energy >= 500) cons.push(`Calorie-dense (${Math.round(r.energy)} kcal / 100g)`);
  else if (r.energy > 0 && r.energy <= 150) pros.push(`Light on calories (${Math.round(r.energy)} kcal / 100g)`);

  // Fiber & protein
  if (r.fiber >= 6) pros.push(`High fiber (${r.fiber.toFixed(1)} g)`);
  else if (r.fiber >= 3) pros.push(`Source of fiber (${r.fiber.toFixed(1)} g)`);
  if (r.protein >= 12) pros.push(`High protein (${r.protein.toFixed(1)} g)`);
  else if (r.protein >= 6) pros.push(`Good protein (${r.protein.toFixed(1)} g)`);

  // Processing
  if (nova === 4) cons.push("Ultra-processed (NOVA 4)");
  else if (nova === 3) cons.push("Processed food (NOVA 3)");
  else if (nova === 1) pros.push("Whole / unprocessed food (NOVA 1)");
  else if (nova === 2) pros.push("Minimally processed (NOVA 2)");

  // Additives
  if (additives >= 5) cons.push(`Many additives (${additives})`);
  else if (additives >= 1) cons.push(`Contains ${additives} additive${additives > 1 ? "s" : ""}`);
  else if (additives === 0 && /^[abcde]$/.test(grade)) pros.push("No additives detected");

  if (hasPalm) cons.push("Contains palm oil");
  else if (palmFree) pros.push("Palm-oil free");

  // Diet
  if (ingrTags.includes("en:vegan")) pros.push("Vegan-friendly");
  else if (ingrTags.includes("en:vegetarian")) pros.push("Vegetarian-friendly");

  // Tag / advice
  let tag: HealthTag;
  if (score >= 8) tag = "EAT";
  else if (score >= 5) tag = "LIMIT";
  else tag = "AVOID";

  if (tag === "EAT") {
    advice.push("Solid pick — fits comfortably in a balanced daily diet.");
    advice.push("Pair with fresh produce and plenty of water through the day.");
  } else if (tag === "LIMIT") {
    advice.push("Enjoy in moderation — keep portions modest.");
    advice.push("Balance it with vegetables, fruits, or whole grains in the same meal.");
    if (r.salt >= 1) advice.push("Drink extra water to offset the sodium load.");
  } else {
    advice.push("Best treated as an occasional indulgence, not a daily staple.");
    advice.push("Stick to a small serving and avoid stacking other snacks today.");
    if (r.sugar >= 15)
      advice.push("A 15-20 min walk after eating helps blunt the sugar spike.");
    if (r.saturatedFat >= 5)
      advice.push("Skip other fried or fatty foods for the rest of the day.");
    if (CHIPS_REGEX.test(cats))
      advice.push("Pair with a glass of water — fried snacks dehydrate you.");
    if (SUGARY_DRINK_REGEX.test(cats))
      advice.push("Liquid sugar hits fastest — sip slowly or dilute with water.");
  }

  return {
    score,
    tag,
    label: tag === "EAT" ? "HEALTHY" : tag === "LIMIT" ? "MODERATE" : "AVOID",
    color: getHealthColor(score),
    pros,
    cons,
    advice,
    nutriscoreGrade: /^[abcde]$/.test(grade) ? grade : undefined,
    novaGroup: Number.isFinite(nova) ? (nova as number) : undefined,
    additivesCount: additives,
    resolved: r,
  };
}

// ---------- Backwards-compatible exports ----------

// Old call signature: pass nutriments only. New: pass full product.
export function computeHealthScore(
  input: ScorableNutriments | ScorableProduct | undefined | null,
): number {
  if (!input) return analyzeProduct({}).score;
  // Heuristic: if it looks like a product (has nutriments key or score-related keys), use full path.
  if (
    "nutriments" in (input as object) ||
    "nutriscore_grade" in (input as object) ||
    "nova_group" in (input as object) ||
    "categories_tags" in (input as object)
  ) {
    return analyzeProduct(input as ScorableProduct).score;
  }
  return analyzeProduct({ nutriments: input as ScorableNutriments }).score;
}

export function getHealthTag(score: number): HealthTag {
  if (score >= 8) return "EAT";
  if (score >= 5) return "LIMIT";
  return "AVOID";
}

export function getHealthColor(score: number): string {
  if (score <= 3) return "#e74c3c"; // red
  if (score <= 6) return "#f39c12"; // amber
  return "#27ae60"; // green
}

export function getHealthLabel(score: number): HealthLabel {
  if (score <= 3) return "AVOID";
  if (score <= 6) return "MODERATE";
  return "HEALTHY";
}

// Gradient stops for the meter, left → right (red → amber → green).
// Typed as a non-empty tuple so `expo-linear-gradient` accepts it directly.
export const HEALTH_GRADIENT = [
  "#e74c3c",
  "#ff7043",
  "#f39c12",
  "#fbc02d",
  "#7cb342",
  "#27ae60",
] as const;
