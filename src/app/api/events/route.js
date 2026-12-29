import Event from "@/models/event.model";
import Organizer from "@/models/organizer.model";
import {
  badRequest,
  created,
  forbidden,
  handler,
  ok,
  pagination,
  readJson,
} from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { eventDTO } from "@/lib/server/serialize";
import { availability, validateLayout } from "@/lib/server/stalls";
import { slugify } from "@/lib/data";

export const dynamic = "force-dynamic";

/** GET /api/events?category&city&q&page&limit — public, published only */
export const GET = handler(async (req) => {
  const sp = new URL(req.url).searchParams;
  const { page, limit, skip } = pagination(req);

  const activeOrgs = await Organizer.find({ status: "active" }).select("_id").lean();
  const filter = {
    published: true,
    organizer: { $in: activeOrgs.map((o) => o._id) },
  };
  if (sp.get("category")) filter.category = sp.get("category");
  if (sp.get("city")) filter.city = new RegExp(sp.get("city"), "i");
  if (sp.get("q")) {
    const rx = new RegExp(sp.get("q"), "i");
    filter.$or = [{ name: rx }, { tagline: rx }, { venue: rx }];
  }

  const [docs, total] = await Promise.all([
    Event.find(filter)
      .populate("organizer")
      .sort({ featured: -1, startDate: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Event.countDocuments(filter),
  ]);

  const events = await Promise.all(
    docs.map(async (e) => ({
      ...eventDTO(e, e.organizer),
      availability: await availability(e),
    }))
  );

  return ok({ events, page, limit, total, pages: Math.ceil(total / limit) });
});

/** POST /api/events — organizer creates an event + ground layout */
export const POST = handler(async (req) => {
  const user = await requirePermission(req, "events:create");
  const organizer = await Organizer.findById(user.organizer);
  if (!organizer) throw badRequest("Create your organizer profile first");
  if (organizer.status !== "active")
    throw forbidden("Suspended organizers cannot publish events");

  const body = await readJson(req);
  const {
    name,
    tagline = "",
    category,
    city,
    venue,
    address = "",
    startDate,
    endDate,
    gatesOpen,
    image,
    accent,
    footfall,
    categories = [],
    about = "",
    attractions = [],
    perks = [],
    layout,
    published = true,
  } = body;

  if (!name?.trim() || name.trim().length < 4)
    throw badRequest("Event name must be at least 4 characters");
  if (!category) throw badRequest("Category is required");
  if (!venue?.trim()) throw badRequest("Venue is required");

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(+start) || Number.isNaN(+end))
    throw badRequest("Valid start and end dates are required");
  if (end < start) throw badRequest("The event cannot end before it starts");
  if (start < new Date(new Date().toDateString()))
    throw badRequest("Events must start in the future");
  if (Number(footfall) < 500) throw badRequest("Expected footfall must be at least 500");

  const safeLayout = validateLayout(layout);

  let slug = slugify(name);
  if (await Event.exists({ slug })) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const event = await Event.create({
    slug,
    name: name.trim(),
    tagline,
    category,
    city: city || organizer.city,
    venue: venue.trim(),
    address,
    startDate: start,
    endDate: end,
    gatesOpen,
    image,
    accent,
    footfall: Number(footfall) || 1000,
    published: !!published,
    featured: false,
    organizer: organizer._id,
    categories,
    about,
    attractions,
    perks,
    layout: safeLayout,
  });

  await Organizer.updateOne({ _id: organizer._id }, { $inc: { eventsHosted: 1 } });

  return created({ event: eventDTO(event, organizer) });
});
