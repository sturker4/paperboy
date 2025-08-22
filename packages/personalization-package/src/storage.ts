import type { UserState } from "./types";

export const DEFAULT_STORAGE_KEY = "paperboy_user";

export function saveUser(u: UserState, key = DEFAULT_STORAGE_KEY) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(u));
}

export function loadUser<T = UserState>(key = DEFAULT_STORAGE_KEY): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function clearUser(key = DEFAULT_STORAGE_KEY) {
  if (typeof window === "undefined") return;
  localStorage.removeItem(key);
}


