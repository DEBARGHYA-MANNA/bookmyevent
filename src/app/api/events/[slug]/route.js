import Booking from "@/models/booking.model";
import Event from "@/models/event.model";
import Organizer from "@/models/organizer.model";
import {
  conflict,
  forbidden,
  handler,
  notFound,
  ok,
  readJson,
} from "@/lib/server/api";
import { currentUser } from "@/lib/server/auth";
import { requirePermission } from "@/lib/server/rbac";
import { eventDTO } from "@/lib/server/serialize";
import { decodeId } from "@/lib/server/publicId";
import { availability, validateLayout } from "@/lib/server/stalls";

export const dynamic = "force-dynamic";

const bySlugOrId = async (slug) => {
  const decoded = decodeId(slug);
  const query = decoded
    ? { $or: [{ slug }, { _id: decoded }] }
    : { slug };
  return Event.findOne(query).populate("organizer");
};

/** GET /api/events/:slug — event + layout + live availability */
export const GET = handler(async (req, { params }) => {
  const { slug } = await params;
  const event = await bySlugOrId(slug);
  if (!event) throw notFound("Event not found");

  const viewer = await currentUser(req);
  const isOwner =
    viewer?.organizer && String(viewer.organizer) === String(event.organizer?._id);
  if (!event.published && viewer?.role !== "admin" && !isOwner)
    throw notFound("Event not found");

  return ok({
    event: eventDTO(event, event.organizer),
    availability: await availability(event),
  });
});

/** PATCH /api/events/:slug — owner updates basics / layout / publish state */
export const PATCH = handler(async (req, { params }) => {
  const { slug } = await params;
  const user = await requirePermission(req, "events:update");
  const event = await bySlugOrId(slug);
  if (!event) throw notFound("Event not found");

  if (user.role === "organizer") {
    if (String(event.organizer?._id) !== String(user.organizer))
      throw forbidden("This event belongs to another organizer");
    const org = await Organizer.findById(user.organizer).lean();
    if (org?.status !== "active") throw forbidden("Your organizer account is suspended");
  }

  const body = await readJson(req);
  const editable = [
    "name", "tagline", "category", "city", "venue", "address", "gatesOpen",
    "image", "accent", "footfall", "categories", "about", "attractions",
    "perks", "published",
  ];
  for (const key of editable)
    if (body[key] !== undefined) event[key] = body[key];

  if (body.startDate) event.startDate = new Date(body.startDate);
  if (body.endDate) event.endDate = new Date(body.endDate);
  if (event.endDate < event.startDate)
    throw conflict("The event cannot end before it starts");

  if (body.layout) {
    const bookings = await Booking.countDocuments({ event: event._id });
    if (bookings > 0)
      throw conflict(
        `The ground plan is locked — ${bookings} stall(s) are already allotted`
      );
    event.layout = validateLayout(body.layout);
  }

  await event.save();
  return ok({ event: eventDTO(event, event.organizer) });
});

/** DELETE /api/events/:slug — only while nothing is booked */
export const DELETE = handler(async (req, { params }) => {
  const { slug } = await params;
  const user = await requirePermission(req, "events:delete");
  const event = await bySlugOrId(slug);
  if (!event) throw notFound("Event not found");

  if (user.role === "organizer") {
    if (String(event.organizer?._id) !== String(user.organizer))
      throw forbidden("This event belongs to another organizer");
    if (event.organizer?.status !== "active")
      throw forbidden("Your organizer account is suspended");
  }

  const bookings = await Booking.countDocuments({ event: event._id });
  if (bookings > 0)
    throw conflict(`Cannot delete — ${bookings} stall(s) are already allotted`);

  await event.deleteOne();
  return ok({ deleted: true });
});
