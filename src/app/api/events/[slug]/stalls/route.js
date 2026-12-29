import Event from "@/models/event.model";
import { handler, notFound, ok } from "@/lib/server/api";
import { availability } from "@/lib/server/stalls";

export const dynamic = "force-dynamic";

/**
 * GET /api/events/:slug/stalls
 * → { statuses: { "A-1": "available" | "booked" }, zones: [...], stats: {...} }
 * Same shape the frontend's local `statusMap()` / `eventStats()` produce.
 */
export const GET = handler(async (_req, { params }) => {
  const { slug } = await params;
  const event = await Event.findOne({ slug }).lean();
  if (!event) throw notFound("Event not found");
  return ok(await availability(event));
});
