import { connectDB, readyState } from "@/lib/server/mongoose";

export const dynamic = "force-dynamic";

/**
 * Liveness + readiness probe.
 * Always 200 while the app itself is healthy; `db` reports MongoDB separately
 * so an unreachable database never takes the whole deployment down.
 */
export async function GET() {
  let db = "down";
  let error;
  try {
    await connectDB();
    db = readyState() === 1 ? "up" : "connecting";
  } catch (err) {
    error = err?.message?.slice(0, 140);
  }

  return Response.json({
    ok: true,
    service: "bookmyevent-api",
    db,
    ...(error ? { dbError: error } : {}),
    time: new Date().toISOString(),
  });
}
