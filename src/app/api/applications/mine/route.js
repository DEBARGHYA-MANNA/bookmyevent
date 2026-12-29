import Application from "@/models/application.model";
import { handler, ok } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { applicationDTO, eventDTO } from "@/lib/server/serialize";
import { availability, zoneOf } from "@/lib/server/stalls";

export const dynamic = "force-dynamic";

/** GET /api/applications/mine — vendor desk (all events, newest first) */
export const GET = handler(async (req) => {
  const user = await requirePermission(req, "applications:read:own");

  const docs = await Application.find({ vendor: user._id })
    .populate("event")
    .sort({ submittedAt: -1 })
    .lean();

  const applications = await Promise.all(
    docs.map(async (a) => {
      const event = a.event;
      const zone = a.allottedStallId ? zoneOf(event?.layout, a.allottedStallId) : null;
      return {
        ...applicationDTO(a),
        event: event ? eventDTO(event) : null,
        allottedZone: zone,
        // Offers need live availability so the vendor can pick a free stall.
        availability: a.status === "offer" && event ? await availability(event) : null,
      };
    })
  );

  return ok({ applications });
});
