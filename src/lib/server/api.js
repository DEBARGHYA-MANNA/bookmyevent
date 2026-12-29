import jwt from "jsonwebtoken";
import { connectDB } from "@/lib/server/mongoose";
import { getSettings } from "@/models/settings.model";

/** Thrown by services/controllers to produce a specific HTTP status. */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (m, d) => new ApiError(400, m, d);
export const unauthorized = (m = "Sign in to continue") => new ApiError(401, m);
export const forbidden = (m = "You don't have access to this resource") =>
  new ApiError(403, m);
export const notFound = (m = "Not found") => new ApiError(404, m);
export const conflict = (m, d) => new ApiError(409, m, d);

export const ok = (data, init) =>
  Response.json({ success: true, data }, { status: 200, ...init });

export const created = (data) =>
  Response.json({ success: true, data }, { status: 201 });

export function fail(status, message, details) {
  return Response.json(
    { success: false, message, ...(details ? { details } : {}) },
    { status }
  );
}

/** Maps any thrown value to a clean JSON error response. */
export function toErrorResponse(err) {
  if (err instanceof ApiError) return fail(err.status, err.message, err.details);

  if (err?.name === "ValidationError") {
    const details = Object.fromEntries(
      Object.entries(err.errors || {}).map(([k, v]) => [k, v.message])
    );
    return fail(400, "Validation failed", details);
  }
  if (err?.name === "CastError") return fail(400, `Invalid ${err.path}`);
  if (err?.code === 11000)
    return fail(409, "That record already exists", err.keyValue);

  const offline =
    err?.name === "MongooseServerSelectionError" ||
    /ECONNREFUSED|ENOTFOUND|server selection/i.test(err?.message || "");
  if (offline)
    return fail(
      503,
      "Database unavailable — start MongoDB and set MONGODB_URI, then retry."
    );

  console.error("[api]", err);
  return fail(500, "Something went wrong on our end");
}

/**
 * Wraps a route handler: connects to Mongo, catches everything.
 *   export const POST = handler(async (req, ctx) => ok(...));
 */
export function handler(fn) {
  return async (req, ctx) => {
    const started = Date.now();
    let response;
    try {
      await connectDB();
      await assertNotMaintenance(req);
      assertSameOriginForCookieAuth(req);
      response = await fn(req, ctx);
    } catch (err) {
      response = toErrorResponse(err);
    }
    // Lightweight observability: one structured line per request (no bodies,
    // no tokens) — route it to your log aggregator / p95 dashboard as-is.
    console.info(
      `[api] ${req.method} ${safePath(req)} ${response.status} ${Date.now() - started}ms`
    );
    return response;
  };
}

function safePath(req) {
  try {
    return new URL(req.url).pathname;
  } catch {
    return "?";
  }
}

/**
 * CSRF guard for cookie-authenticated mutations: when auth arrives via the
 * httpOnly cookie (not a Bearer header) and the browser sends an Origin /
 * Referer from a different host, reject. Bearer-token API clients and
 * same-origin browser calls are unaffected. (SameSite=Lax is the second
 * layer; this covers older browsers and sub-domain tricks.)
 */
export function assertSameOriginForCookieAuth(req) {
  const method = (req.method || "GET").toUpperCase();
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) return;
  if (req.headers.get("authorization")?.startsWith("Bearer ")) return;
  if (!/(?:^|;\s*)bme_token=/.test(req.headers.get("cookie") || "")) return;

  const origin = req.headers.get("origin") || req.headers.get("referer");
  if (!origin) return;
  const host = req.headers.get("host");
  if (!host) return;
  try {
    if (new URL(origin).host !== host)
      throw new ApiError(403, "Cross-site request blocked");
  } catch (err) {
    if (err instanceof ApiError) throw err;
    /* unparseable origin → let the route's own auth decide */
  }
}

/**
 * Maintenance mode (settings.maintenanceMode): every non-admin route answers
 * 503 so the frontend can fall back to its demo seed / show a holding state.
 * Admin routes and the seed endpoint stay reachable for operators.
 */
async function assertNotMaintenance(req) {
  let pathname = "";
  try {
    pathname = new URL(req.url).pathname;
  } catch {
    return;
  }
  if (pathname.startsWith("/api/admin/") || pathname === "/api/seed") return;

  const settings = await getSettings();
  if (!settings.maintenanceMode) return;

  // Signed-in admins may still pass (token may arrive via header or cookie).
  let token = null;
  const header = req.headers.get("authorization");
  if (header?.startsWith("Bearer ")) token = header.slice(7).trim();
  if (!token) {
    const match = (req.headers.get("cookie") || "").match(/(?:^|;\s*)bme_token=([^;]+)/);
    token = match?.[1] || null;
  }
  if (token) {
    try {
      const secret = process.env.JWT_SECRET || "bookmyevent-dev-secret-change-me";
      if (jwt.verify(token, secret).role === "admin") return;
    } catch {
      /* invalid token → treated as signed out */
    }
  }
  throw new ApiError(503, "bookmyevent is in maintenance mode — we'll be back shortly.");
}

/** Safely parse a JSON body. */
export async function readJson(req) {
  try {
    return (await req.json()) ?? {};
  } catch {
    throw badRequest("Request body must be valid JSON");
  }
}

/** Pull pagination params with sane caps. */
export function pagination(req) {
  const sp = new URL(req.url).searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, Number(sp.get("limit")) || 20));
  return { page, limit, skip: (page - 1) * limit };
}
