import Application from "@/models/application.model";
import Booking from "@/models/booking.model";
import Event from "@/models/event.model";
import Organizer from "@/models/organizer.model";
import { handler, notFound, ok } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { eventDTO, organizerDTO } from "@/lib/server/serialize";
import { availability } from "@/lib/server/stalls";

export const dynamic = "force-dynamic";

/** GET /api/organizers/me — profile, every owned event (incl. drafts), aggregates */
export const GET = handler(async (req) => {
  const user = await requirePermission(req, "organizers:readOwn");
  const organizer = await Organizer.findById(user.organizer).lean();
  if (!organizer) throw notFound("No organizer profile yet — register one first");

  const docs = await Event.find({ organizer: organizer._id })
    .sort({ startDate: 1 })
    .lean();

  const events = await Promise.all(
    docs.map(async (e) => {
      const avail = await availability(e);
      const apps = await Application.find({ event: e._id }).select("status").lean();
      return {
        ...eventDTO(e, organizer),
        availability: avail,
        applicationCounts: {
          total: apps.length,
          pending: apps.filter((a) => a.status === "pending").length,
          offer: apps.filter((a) => a.status === "offer").length,
          approved: apps.filter((a) => a.status === "approved").length,
        },
      };
    })
  );

  const eventIds = docs.map((e) => e._id);
  const [pending, bookings] = await Promise.all([
    Application.countDocuments({ event: { $in: eventIds }, status: "pending" }),
    Booking.find({ event: { $in: eventIds } }).select("price").lean(),
  ]);

  return ok({
    organizer: organizerDTO(organizer),
    events,
    stats: {
      events: events.length,
      pendingReviews: pending,
      stallsAllotted: bookings.length,
      revenue: bookings.reduce((a, b) => a + (b.price || 0), 0),
    },
  });
});
