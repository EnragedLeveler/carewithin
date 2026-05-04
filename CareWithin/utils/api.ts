import { API_BASE_URL } from "./config";
import { getDeviceId } from "./deviceId";
import type { HistoryItem, Profile } from "./storage";

const TIMEOUT_MS = 6000;

interface ApiUser extends Profile {
  history: HistoryItem[];
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      console.log(`[api] ${path} -> ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.log(`[api] ${path} failed:`, (err as Error).message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchUser(): Promise<ApiUser | null> {
  const deviceId = await getDeviceId();
  return request<ApiUser>(`/api/users/${deviceId}`);
}

export async function upsertProfile(
  profile: Omit<Profile, "deviceId">,
): Promise<ApiUser | null> {
  const deviceId = await getDeviceId();
  return request<ApiUser>(`/api/users/${deviceId}`, {
    method: "PUT",
    body: JSON.stringify(profile),
  });
}

export async function pushScan(item: HistoryItem): Promise<HistoryItem[] | null> {
  const deviceId = await getDeviceId();
  return request<HistoryItem[]>(`/api/users/${deviceId}/history`, {
    method: "POST",
    body: JSON.stringify(item),
  });
}

export async function patchHistoryItem(
  itemId: string,
  patch: Partial<Pick<HistoryItem, "consumed">>,
): Promise<HistoryItem | null> {
  const deviceId = await getDeviceId();
  return request<HistoryItem>(
    `/api/users/${deviceId}/history/${encodeURIComponent(itemId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(patch),
    },
  );
}

export type SignupPayload = {
  deviceId: string;
  name: string;
  email: string;
  allergies: string[];
  password?: string;
};

export async function signup(
  payload: SignupPayload,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      return {
        ok: false,
        message: body.error ?? `Request failed (${res.status})`,
      };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, message: (err as Error).message };
  } finally {
    clearTimeout(timer);
  }
}
