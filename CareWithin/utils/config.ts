import Constants from "expo-constants";

// Source order:
//   1. app.json -> expo.extra.apiBaseUrl
//   2. fallback to Android-emulator localhost
//
// To point at a different host (iOS sim / LAN device / staging), edit app.json.
export const API_BASE_URL: string =
  (Constants.expoConfig?.extra as { apiBaseUrl?: string } | undefined)
    ?.apiBaseUrl ?? "http://10.0.2.2:3000";
