import Application from "@/models/application.model";
import Booking from "@/models/booking.model";
import Event from "@/models/event.model";
import Organizer from "@/models/organizer.model";
import { getSettings } from "@/models/settings.model";
import { handler, ok } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";

export const dynamic = "force-dynamic";

/** GET /api/admin/stats — platform control-room numbers */
export const GET = handler(async (req) => {
  await requirePermission(req, "admin:access");
  const settings = await getSettings();

  const [organizers, suspended, events, published, bookings, apps] =
    await Promise.all([
      Organizer.countDocuments(),
      Organizer.countDocuments({ status: "suspended" }),
      Event.countDocuments(),
      Event.countDocuments({ published: true }),
      Booking.find().select("price").lean(),
      Application.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    ]);

  const gmv = bookings.reduce((a, b) => a + (b.price || 0), 0);
  const byStatus = Object.fromEntries(apps.map((a) => [a._id, a.n]));

  return ok({
    organizers: { total: organizers, suspended, active: organizers - suspended },
    events: { total: events, published, drafts: events - published },
    applications: {
      total: Object.values(byStatus).reduce((a, b) => a + b, 0),
      ...{ pending: 0, approved: 0, rejected: 0, offer: 0, ...byStatus },
    },
    stalls: { allotted: bookings.length },
    money: {
      gmv,
      platformFee: Math.round((gmv * settings.commissionPct) / 100),
      commissionPct: settings.commissionPct,
      gstPct: settings.gstPct,
    },
  });
});
