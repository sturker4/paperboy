import crypto from "crypto";

/**
 * Normalizes a URL by removing hash fragments and tracking parameters
 * @param url - The URL to normalize
 * @returns The normalized URL string
 */
export function normalizeUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    // Remove common tracking parameters
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid"]
      .forEach(param => u.searchParams.delete(param));
    return u.toString();
  } catch {
    return url;
  }
}

/**
 * Generates a unique ID from a URL using SHA-1 hash
 * @param url - The URL to generate an ID from
 * @returns A 16-character hexadecimal ID
 */
export function idFrom(url: string): string {
  return crypto.createHash("sha1").update(url).digest("hex").slice(0, 16);
}

/**
 * Returns the current timestamp in ISO format
 * @returns ISO timestamp string
 */
export function nowIso(): string {
  return new Date().toISOString();
}
