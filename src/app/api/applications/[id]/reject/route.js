import Application from "@/models/application.model";
import Organizer from "@/models/organizer.model";
import { forbidden, handler, notFound, ok } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { rejectApplication } from "@/lib/server/allotment";
import { applicationDTO } from "@/lib/server/serialize";
import { decodeId } from "@/lib/server/publicId";

export const dynamic = "force-dynamic";

/** POST /api/applications/:id/reject */
export const POST = handler(async (req, { params }) => {
  const { id } = await params;
  const user = await requirePermission(req, "applications:reject");
  if (user.role === "organizer") {
    const org = await Organizer.findById(user.organizer).select("status").lean();
    if (org?.status !== "active")
      throw forbidden("Your organizer account is suspended");
  }

  let appId = decodeId(id) || id;
  if (!decodeId(id)) {
    const doc = await Application.findOne({ code: id }).select("_id").lean();
    if (!doc) throw notFound("Application not found");
    appId = doc._id;
  }

  await rejectApplication(
    appId,
    user.role === "admin" ? null : user.organizer
  );
  const appDoc = await Application.findById(appId).populate("event");
  return ok({ application: applicationDTO(appDoc) });
});
