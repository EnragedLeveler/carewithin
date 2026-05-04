import AsyncStorage from "@react-native-async-storage/async-storage";

const DEVICE_ID_KEY = "deviceId";

// Crockford-ish lowercase id, ~22 chars. Sufficient for an anonymous app key.
function generateId(): string {
  const random = () =>
    Math.random().toString(36).slice(2, 12).padStart(10, "0");
  return `${Date.now().toString(36)}-${random()}-${random()}`;
}

let cached: string | null = null;

export async function getDeviceId(): Promise<string> {
  if (cached) return cached;

  const existing = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (existing) {
    cached = existing;
    return existing;
  }

  const fresh = generateId();
  await AsyncStorage.setItem(DEVICE_ID_KEY, fresh);
  cached = fresh;
  return fresh;
}

