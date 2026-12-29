import Application from "@/models/application.model";
import { handler, notFound, ok } from "@/lib/server/api";
import { requireRole } from "@/lib/server/auth";
import { rejectApplication } from "@/lib/server/allotment";

export const dynamic = "force-dynamic";

/** POST /api/applications/:id/reject */
export const POST = handler(async (req, { params }) => {
  const { id } = await params;
  const user = await requireRole(req, "organizer", "admin");

  let appId = id;
  if (!/^[0-9a-f]{24}$/i.test(id)) {
    const doc = await Application.findOne({ code: id }).select("_id").lean();
    if (!doc) throw notFound("Application not found");
    appId = doc._id;
  }

  const result = await rejectApplication(
    appId,
    user.role === "admin" ? null : user.organizer
  );
  return ok(result);
});
