import Event from "@/models/event.model";
import { badRequest, handler, notFound, ok, readJson } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { eventDTO } from "@/lib/server/serialize";

export const dynamic = "force-dynamic";

/** PATCH /api/admin/events/:id   { published?, featured? } — id or slug */
export const PATCH = handler(async (req, { params }) => {
  const { id } = await params;
  await requirePermission(req, "admin:access");
  const { published, featured } = await readJson(req);

  const patch = {};
  if (published !== undefined) patch.published = !!published;
  if (featured !== undefined) patch.featured = !!featured;
  if (!Object.keys(patch).length)
    throw badRequest("Provide `published` and/or `featured`");

  const filter = /^[0-9a-f]{24}$/i.test(id) ? { _id: id } : { slug: id };
  const event = await Event.findOneAndUpdate(filter, { $set: patch }, { new: true })
    .populate("organizer");
  if (!event) throw notFound("Event not found");

  return ok({ event: eventDTO(event, event.organizer) });
});
