import Application from "@/models/application.model";
import Organizer from "@/models/organizer.model";
import { forbidden, handler, notFound, ok } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { approveApplication, availabilityFor } from "@/lib/server/allotment";
import { applicationDTO } from "@/lib/server/serialize";
import { decodeId } from "@/lib/server/publicId";

export const dynamic = "force-dynamic";

const resolveId = async (id) => {
  const mongoId = decodeId(id);
  if (mongoId) return mongoId;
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
  const user = await requirePermission(req, "applications:approve");
  if (user.role === "organizer") {
    const org = await Organizer.findById(user.organizer).select("status").lean();
    if (org?.status !== "active")
      throw forbidden("Your organizer account is suspended");
  }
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
