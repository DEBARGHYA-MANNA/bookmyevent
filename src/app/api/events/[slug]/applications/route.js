import Application from "@/models/application.model";
import Event from "@/models/event.model";
import { forbidden, handler, notFound, ok } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { applicationDTO } from "@/lib/server/serialize";
import { availability, bookedSet } from "@/lib/server/stalls";

export const dynamic = "force-dynamic";

const ORDER = { pending: 0, offer: 1, approved: 2, rejected: 3 };

/** GET /api/events/:slug/applications?status= — organizer review board */
export const GET = handler(async (req, { params }) => {
  const { slug } = await params;
  const user = await requirePermission(req, "events:readApplications");

  const event = await Event.findOne({ slug });
  if (!event) throw notFound("Event not found");
  if (
    user.role === "organizer" &&
    String(event.organizer) !== String(user.organizer)
  )
    throw forbidden("This event belongs to another organizer");

  const filter = { event: event._id };
  const status = new URL(req.url).searchParams.get("status");
  if (status) filter.status = status;

  const docs = await Application.find(filter).lean();
  const booked = await bookedSet(event._id);

  const applications = docs
    .map((a) => ({
      ...applicationDTO({ ...a, event }),
      // What "Approve" would allot right now — powers the organizer preview chip.
      expectedStallId:
        a.status === "pending"
          ? a.preferences.find((id) => !booked.has(id)) || null
          : null,
    }))
    .sort(
      (a, b) =>
        ORDER[a.status] - ORDER[b.status] ||
        String(a.submittedAt).localeCompare(String(b.submittedAt))
    );

  const counts = { pending: 0, approved: 0, offer: 0, rejected: 0 };
  for (const a of applications) counts[a.status]++;

  return ok({ applications, counts, availability: await availability(event) });
});
