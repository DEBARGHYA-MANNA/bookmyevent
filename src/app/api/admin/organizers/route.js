import Event from "@/models/event.model";
import Organizer from "@/models/organizer.model";
import { handler, ok } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { organizerDTO } from "@/lib/server/serialize";

export const dynamic = "force-dynamic";

/** GET /api/admin/organizers — every organization + owned event count */
export const GET = handler(async (req) => {
  await requirePermission(req, "admin:access");

  const docs = await Organizer.find().sort({ createdAt: 1 }).lean();
  const counts = await Event.aggregate([
    { $group: { _id: "$organizer", n: { $sum: 1 } } },
  ]);
  const byId = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));

  return ok({
    organizers: docs.map((o) => ({
      ...organizerDTO(o),
      eventCount: byId[String(o._id)] || 0,
    })),
  });
});
