import Event from "@/models/event.model";
import Organizer from "@/models/organizer.model";
import { getSettings } from "@/models/settings.model";
import { handler, ok } from "@/lib/server/api";
import { eventDTO, settingsDTO } from "@/lib/server/serialize";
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

  return ok({
    settings: settingsDTO(settings),
    categories: settings.categories,
    events: payload,
  });
});
