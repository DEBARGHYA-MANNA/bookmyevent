import Application from "@/models/application.model";
import { badRequest, handler, notFound, ok, readJson } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { availabilityFor, chooseStall } from "@/lib/server/allotment";
import { applicationDTO } from "@/lib/server/serialize";
import { decodeId } from "@/lib/server/publicId";

export const dynamic = "force-dynamic";

/**
 * POST /api/applications/:id/choose-stall  { stallId }
 * Resolves an "offer" when all three preferences were taken.
 */
export const POST = handler(async (req, { params }) => {
  const { id } = await params;
  const user = await requirePermission(req, "applications:chooseStall");
  const { stallId } = await readJson(req);

  if (!stallId || !/^[A-H]-\d+$/.test(stallId))
    throw badRequest("A valid stallId like \"B-4\" is required");

  let appId = decodeId(id) || id;
  if (!decodeId(id)) {
    const doc = await Application.findOne({ code: id }).select("_id").lean();
    if (!doc) throw notFound("Application not found");
    appId = doc._id;
  }

  const result = await chooseStall(appId, stallId, user._id);
  const appDoc = await Application.findById(appId).populate("event");

  return ok({
    application: applicationDTO(appDoc),
    allottedStallId: result.allotted,
    availability: await availabilityFor(appDoc.event?._id),
  });
});
