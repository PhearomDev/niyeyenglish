export const CUSTOM_API_KEY_STORAGE = "articulate_custom_gemini_api_key";

export function getCustomApiKey(): string {
  try {
    return localStorage.getItem(CUSTOM_API_KEY_STORAGE)?.trim() || "";
  } catch {
    return "";
  }
}

export function setCustomApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(CUSTOM_API_KEY_STORAGE, trimmed);
    } else {
      localStorage.removeItem(CUSTOM_API_KEY_STORAGE);
    }
  } catch (e) {
    console.warn("Failed to update custom API key in localStorage", e);
  }
}

export function getApiHeaders(additionalHeaders?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...additionalHeaders,
  };
  const key = getCustomApiKey();
  if (key) {
    headers["x-gemini-api-key"] = key;
  }
  return headers;
}
