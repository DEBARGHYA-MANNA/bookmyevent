import { connectDB } from "@/lib/server/mongoose";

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
    try {
      await connectDB();
      return await fn(req, ctx);
    } catch (err) {
      return toErrorResponse(err);
    }
  };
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
