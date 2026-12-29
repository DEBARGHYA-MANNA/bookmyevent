import Organizer from "@/models/organizer.model";
import { badRequest, handler, notFound, ok, readJson } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { organizerDTO } from "@/lib/server/serialize";
import { decodeId } from "@/lib/server/publicId";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/admin/organizers/:id   { verified?, status? }
 * Suspending hides every event owned by that organizer from the public API.
 */
export const PATCH = handler(async (req, { params }) => {
  const { id } = await params;
  await requirePermission(req, "admin:access");
  const { verified, status } = await readJson(req);

  const patch = {};
  if (verified !== undefined) patch.verified = !!verified;
  if (status !== undefined) {
    if (!["active", "suspended"].includes(status))
      throw badRequest("status must be 'active' or 'suspended'");
    patch.status = status;
  }
  if (!Object.keys(patch).length)
    throw badRequest("Provide `verified` and/or `status`");

  const organizer = await Organizer.findByIdAndUpdate(
    decodeId(id) || id,
    { $set: patch },
    { new: true }
  );
  if (!organizer) throw notFound("Organizer not found");

  return ok({ organizer: organizerDTO(organizer) });
});
