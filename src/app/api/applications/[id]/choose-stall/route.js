import Application from "@/models/application.model";
import { badRequest, handler, notFound, ok, readJson } from "@/lib/server/api";
import { requireRole } from "@/lib/server/auth";
import { availabilityFor, chooseStall } from "@/lib/server/allotment";

export const dynamic = "force-dynamic";

/**
 * POST /api/applications/:id/choose-stall  { stallId }
 * Resolves an "offer" when all three preferences were taken.
 */
export const POST = handler(async (req, { params }) => {
  const { id } = await params;
  const user = await requireRole(req, "vendor");
  const { stallId } = await readJson(req);

  if (!stallId || !/^[A-H]-\d+$/.test(stallId))
    throw badRequest("A valid stallId like \"B-4\" is required");

  let appId = id;
  if (!/^[0-9a-f]{24}$/i.test(id)) {
    const doc = await Application.findOne({ code: id }).select("_id").lean();
    if (!doc) throw notFound("Application not found");
    appId = doc._id;
  }

  const result = await chooseStall(appId, stallId, user._id);
  const app = await Application.findById(appId).select("event").lean();

  return ok({
    application: result.application,
    allottedStallId: result.allotted,
    availability: await availabilityFor(app.event),
  });
});
