import Application from "@/models/application.model";
import Event from "@/models/event.model";
import Organizer from "@/models/organizer.model";
import User from "@/models/user.model";
import { getSettings } from "@/models/settings.model";
import { handler, ok } from "@/lib/server/api";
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
 */
export const GET = handler(async () => {
  const settings = await getSettings();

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

  // The single-page store also needs every organizer + application to run
  // the organizer/admin/vendor panels without extra round-trips. (Demo
  // parity: the JSON-fixture build shipped the same data to every visitor.)
  const [organizers, applications, demoVendor] = await Promise.all([
    Organizer.find().sort({ createdAt: 1 }).lean(),
    Application.find().populate("event").sort({ submittedAt: -1 }).lean(),
    User.findOne({ email: "vendor@demo.in" }).select("_id").lean(),
  ]);

  return ok({
    settings: settingsDTO(settings),
    categories: settings.categories,
    events: payload,
    organizers: organizers.map(organizerDTO),
    applications: applications.map(applicationDTO),
    // Lets the frontend flag the demo vendor's own applications ("mine").
    demoVendorId: demoVendor ? String(demoVendor._id) : null,
  });
});
