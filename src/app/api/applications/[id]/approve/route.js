import Application from "@/models/application.model";
import { handler, notFound, ok } from "@/lib/server/api";
import { requireRole } from "@/lib/server/auth";
import { approveApplication, availabilityFor } from "@/lib/server/allotment";
import { applicationDTO } from "@/lib/server/serialize";

export const dynamic = "force-dynamic";

const resolveId = async (id) => {
  if (/^[0-9a-f]{24}$/i.test(id)) return id;
  const doc = await Application.findOne({ code: id }).select("_id").lean();
  if (!doc) throw notFound("Application not found");
  return doc._id;
};

/**
 * POST /api/applications/:id/approve
 *
 * Runs the ranked allotment: the first preference still free is booked.
 * If all three are gone the application becomes an "offer" instead.
 */
export const POST = handler(async (req, { params }) => {
  const { id } = await params;
  const user = await requireRole(req, "organizer", "admin");
  const appId = await resolveId(id);

  const result = await approveApplication(
    appId,
    user.role === "admin" ? null : user.organizer
  );

  const appDoc = await Application.findById(appId).populate("event");

  return ok({
    application: applicationDTO(appDoc),
    allottedStallId: result.allotted,
    outcome: result.allotted ? "approved" : "offer",
    availability: await availabilityFor(appDoc.event?._id),
  });
});
