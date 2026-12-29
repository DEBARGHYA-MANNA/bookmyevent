import Application from "@/models/application.model";
import { forbidden, handler, notFound, ok } from "@/lib/server/api";
import { requireUser } from "@/lib/server/auth";
import { applicationDTO, eventDTO } from "@/lib/server/serialize";
import { decodeId } from "@/lib/server/publicId";
import { availability, zoneOf } from "@/lib/server/stalls";

export const dynamic = "force-dynamic";

const find = (id) => {
  const mongoId = decodeId(id);
  return mongoId
    ? Application.findById(mongoId).populate("event")
    : Application.findOne({ code: id }).populate("event");
};

/** GET /api/applications/:id — by Mongo id or BME-xxxx code */
export const GET = handler(async (req, { params }) => {
  const { id } = await params;
  const user = await requireUser(req);

  const app = await find(id);
  if (!app) throw notFound("Application not found");

  const isOwner = String(app.vendor) === String(user._id);
  const isHost =
    user.organizer && String(app.event?.organizer) === String(user.organizer);
  if (!isOwner && !isHost && user.role !== "admin")
    throw forbidden("You can't view this application");

  const zone = app.allottedStallId
    ? zoneOf(app.event?.layout, app.allottedStallId)
    : null;

  return ok({
    application: applicationDTO(app),
    event: app.event ? eventDTO(app.event) : null,
    allottedZone: zone,
    availability: app.event ? await availability(app.event) : null,
  });
});
