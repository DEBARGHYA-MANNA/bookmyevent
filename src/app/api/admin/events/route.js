import Application from "@/models/application.model";
import Event from "@/models/event.model";
import { handler, ok } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { eventDTO } from "@/lib/server/serialize";
import { availability } from "@/lib/server/stalls";

export const dynamic = "force-dynamic";

/** GET /api/admin/events — every event incl. drafts, with occupancy */
export const GET = handler(async (req) => {
  await requirePermission(req, "admin:access");

  const docs = await Event.find()
    .populate("organizer")
    .sort({ startDate: 1 })
    .lean();

  const events = await Promise.all(
    docs.map(async (e) => ({
      ...eventDTO(e, e.organizer),
      availability: await availability(e),
      applications: await Application.countDocuments({ event: e._id }),
    }))
  );

  return ok({ events });
});
