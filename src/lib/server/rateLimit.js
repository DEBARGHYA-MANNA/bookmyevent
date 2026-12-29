/**
 * Tiny fixed-window rate limiter (in-memory, per process).
 *
 * Good enough for the auth endpoints on a single-instance deployment;
 * behind multiple instances replace the Map with Redis (same API). The
 * store lives on `globalThis` so dev hot-reloads don't reset counters.
 */

const buckets = (globalThis.__bmeRateLimit ??= new Map());

export function rateLimit(key, { max = 10, windowMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now();
  const window = Math.floor(now / windowMs);

  // Opportunistic cleanup so the map can't grow without bound.
  if (buckets.size > 5000)
    for (const [k, v] of buckets) if (v.window !== window) buckets.delete(k);

  const id = `${key}:${window}`;
  const record = buckets.get(id) || { count: 0, window };
  record.count += 1;
  buckets.set(id, record);

  return {
    allowed: record.count <= max,
    limit: max,
    remaining: Math.max(0, max - record.count),
    retryAfter: Math.max(1, Math.ceil(((window + 1) * windowMs - now) / 1000)),
  };
}

/** Best-effort client IP (Vercel/proxies set x-forwarded-for). */
export function clientIp(req) {
  const forwarded = req?.headers?.get?.("x-forwarded-for") || "";
  return forwarded.split(",")[0].trim() || req?.headers?.get?.("x-real-ip") || "unknown";
}
