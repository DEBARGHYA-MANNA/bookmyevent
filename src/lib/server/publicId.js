/**
 * Opaque public ids.
 *
 * Raw MongoDB ObjectIds (24-hex) are never exposed in URLs or on screen.
 * DTOs carry an encoded form instead: base64url of the 12 id bytes
 * (16 chars, URL-safe). Routes decode it back before querying. Slugs and
 * application codes (`BME-3101`) are already public-safe and pass through
 * `encodeId` unchanged; raw 24-hex ids are still accepted by `decodeId`
 * so existing API clients keep working during the transition.
 */

export function encodeId(id) {
  if (id === null || id === undefined) return null;
  const s = String(id);
  if (!/^[0-9a-f]{24}$/i.test(s)) return s; // slug / code / already-encoded
  return Buffer.from(s.toLowerCase(), "hex").toString("base64url");
}

/** Encoded (or raw hex) → 24-hex ObjectId string, or null when not an id. */
export function decodeId(value) {
  if (!value || typeof value !== "string") return null;
  const s = value.trim();
  if (/^[0-9a-f]{24}$/i.test(s)) return s.toLowerCase();
  try {
    const hex = Buffer.from(s, "base64url").toString("hex");
    return /^[0-9a-f]{24}$/.test(hex) ? hex : null;
  } catch {
    return null;
  }
}

export const isMongoId = (value) =>
  typeof value === "string" && /^[0-9a-f]{24}$/i.test(value);
