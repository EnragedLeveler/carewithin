import AsyncStorage from "@react-native-async-storage/async-storage";

import type { HealthLabel, HealthTag } from "./healthScore";

export interface Profile {
  deviceId?: string;
  name: string;
  email: string;
  allergies: string[]; // normalized lowercase tokens
}

// Full product snapshot saved per scan so we can re-render the result screen
// from history without hitting the network again.
export interface ScanDetails {
  brand?: string;
  servingSize?: string;
  quantity?: string;
  ingredients?: string;
  label?: HealthLabel;
  nutriscoreGrade?: string | null;
  novaGroup?: number | null;
  additivesCount?: number;
  nutrients?: {
    energy: number;
    sugar: number;
    salt: number;
    fat: number;
    saturatedFat: number;
    fiber: number;
    protein: number;
    carbs: number;
  };
  pros?: string[];
  cons?: string[];
  advice?: string[];
}

export interface HistoryItem {
  id: string; // barcode (or scan key)
  name: string;
  score: number;
  tag: HealthTag;
  calories: number | string;
  image: string;
  timestamp: number; // ms since epoch (when scanned)
  consumed?: boolean;
  consumedAt?: number | null;
  matchedAllergens?: string[];
  /** Barcode scan vs food picked from the home catalog search */
  origin?: "scan" | "catalog";
  catalogMeta?: {
    source: "healthy" | "packaged";
    catalogId: string;
    listChoice: "eat" | "avoid";
  };
  // Full snapshot of the scan — populated for new scans so users can
  // re-open the full result card from the history tab.
  details?: ScanDetails;
}

const HISTORY_KEY = "history";
const PROFILE_KEY = "profile";
const SIGNUP_KEY = "carewithin_signup_complete";

export const EMPTY_PROFILE: Profile = {
  name: "",
  email: "",
  allergies: [],
};

// ---------- profile ----------

export const getProfile = async (): Promise<Profile> => {
  const raw = await AsyncStorage.getItem(PROFILE_KEY);
  if (!raw) return { ...EMPTY_PROFILE };
  try {
    const parsed = JSON.parse(raw) as Partial<Profile>;
    return {
      ...EMPTY_PROFILE,
      ...parsed,
      allergies: Array.isArray(parsed.allergies)
        ? parsed.allergies.map((a) => String(a).trim().toLowerCase()).filter(Boolean)
        : [],
    };
  } catch {
    return { ...EMPTY_PROFILE };
  }
};

export const saveProfile = async (profile: Profile): Promise<void> => {
  const normalized: Profile = {
    ...profile,
    allergies: profile.allergies
      .map((a) => a.trim().toLowerCase())
      .filter(Boolean),
  };
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(normalized));
};

// Parse a comma / newline separated allergy string into normalized tokens.
export const parseAllergies = (raw: string): string[] =>
  raw
    .split(/[,\n]/)
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);

// Find user-listed allergens that appear in an ingredients string.
export const detectAllergens = (
  ingredientsText: string | undefined | null,
  allergies: string[],
): string[] => {
  if (!ingredientsText || allergies.length === 0) return [];
  const lower = ingredientsText.toLowerCase();
  return allergies.filter((a) => lower.includes(a));
};

// ---------- history ----------

export const saveScan = async (
  item: Omit<HistoryItem, "timestamp" | "consumed" | "consumedAt">,
): Promise<HistoryItem> => {
  const existing = await AsyncStorage.getItem(HISTORY_KEY);
  const data: HistoryItem[] = existing ? JSON.parse(existing) : [];

  const enriched: HistoryItem = {
    ...item,
    consumed: false,
    consumedAt: null,
    timestamp: Date.now(),
  };

  // Replace any prior scan of the same barcode (latest wins) and prepend.
  const next = [enriched, ...data.filter((h) => h.id !== enriched.id)];
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  return enriched;
};

export const getHistory = async (): Promise<HistoryItem[]> => {
  const data = await AsyncStorage.getItem(HISTORY_KEY);
  if (!data) return [];
  try {
    return JSON.parse(data) as HistoryItem[];
  } catch {
    return [];
  }
};

export const setConsumed = async (
  itemId: string,
  consumed: boolean,
): Promise<HistoryItem | null> => {
  const data = await getHistory();
  const idx = data.findIndex((h) => h.id === itemId);
  if (idx < 0) return null;
  const updated: HistoryItem = {
    ...data[idx],
    consumed,
    consumedAt: consumed ? Date.now() : null,
  };
  data[idx] = updated;
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(data));
  return updated;
};

export const replaceHistory = async (items: HistoryItem[]): Promise<void> => {
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(items));
};

export const clearHistory = async (): Promise<void> => {
  await AsyncStorage.removeItem(HISTORY_KEY);
};

// ---------- signup gate (first-run account creation) ----------

export const getSignupComplete = async (): Promise<boolean> => {
  const v = await AsyncStorage.getItem(SIGNUP_KEY);
  if (v === "1") return true;
  const p = await getProfile();
  return !!(p.name?.trim() && p.email?.trim());
};

export const setSignupComplete = async (): Promise<void> => {
  await AsyncStorage.setItem(SIGNUP_KEY, "1");
};
