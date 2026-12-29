import Application from "@/models/application.model";
import Event from "@/models/event.model";
import Organizer from "@/models/organizer.model";
import User from "@/models/user.model";
import { getSettings } from "@/models/settings.model";
import { handler, ok } from "@/lib/server/api";
import { currentUser } from "@/lib/server/auth";
import { encodeId } from "@/lib/server/publicId";
import {
  applicationDTO,
  eventDTO,
  organizerDTO,
  settingsDTO,
} from "@/lib/server/serialize";
import { availability } from "@/lib/server/stalls";

export const dynamic = "force-dynamic";

/**
 * GET /api/bootstrap
 * One call that boots the whole frontend: settings + public events with
 * their layouts and live stall availability.
 *
 * RBAC scoping: organizers/applications are filtered by the caller's role —
 * admins see everything, organizers only their own records/applications,
 * vendors only their own applications, anonymous callers none of it.
 */
export const GET = handler(async (req) => {
  const settings = await getSettings();
  const viewer = await currentUser(req);

  const activeOrgs = await Organizer.find({ status: "active" }).select("_id").lean();
  const events = await Event.find({
    published: true,
    organizer: { $in: activeOrgs.map((o) => o._id) },
  })
    .populate("organizer")
    .sort({ featured: -1, startDate: 1 })
    .lean();

  const payload = await Promise.all(
    events.map(async (e) => ({
      ...eventDTO(e, e.organizer),
      availability: await availability(e),
    }))
  );

  let organizerDocs = [];
  let appFilter = null; // null → no applications for this caller
  let demoVendorId = null;

  if (viewer?.role === "admin") {
    organizerDocs = await Organizer.find().sort({ createdAt: 1 }).lean();
    appFilter = {};
    const demoVendor = await User.findOne({ email: "vendor@demo.in" })
      .select("_id")
      .lean();
    demoVendorId = demoVendor ? encodeId(demoVendor._id) : null;
  } else if (viewer?.role === "organizer" && viewer.organizer) {
    const own = await Organizer.findById(viewer.organizer).lean();
    organizerDocs = own ? [own] : [];
    const ownEvents = await Event.find({ organizer: viewer.organizer })
      .select("_id")
      .lean();
    appFilter = { event: { $in: ownEvents.map((e) => e._id) } };
  } else if (viewer?.role === "vendor") {
    appFilter = { vendor: viewer._id };
    demoVendorId = encodeId(viewer._id);
  }

  const applications = appFilter
    ? await Application.find(appFilter).populate("event").sort({ submittedAt: -1 }).lean()
    : [];

  return ok({
    settings: settingsDTO(settings),
    categories: settings.categories,
    events: payload,
    organizers: organizerDocs.map(organizerDTO),
    applications: applications.map(applicationDTO),
    // Lets the frontend flag the signed-in vendor's own applications ("mine").
    demoVendorId,
  });
});
