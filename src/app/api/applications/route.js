import Application from "@/models/application.model";
import Event from "@/models/event.model";
import {
  badRequest,
  conflict,
  created,
  handler,
  notFound,
  readJson,
} from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { applicationDTO } from "@/lib/server/serialize";
import { bookedSet, isValidStallId } from "@/lib/server/stalls";

export const dynamic = "force-dynamic";

const code = () =>
  `BME-${String(Date.now()).slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;

/**
 * POST /api/applications
 * { eventSlug, businessName, vendorName, email, phone, category,
 *   setup, note, preferences: ["A-2","A-5","B-1"] }
 *
 * A vendor may apply many times — to different events and to the same event —
 * so one business can run several stalls. Only an exact duplicate of their own
 * still-pending preference set is rejected.
 */
export const POST = handler(async (req) => {
  const user = await requirePermission(req, "applications:create");
  const body = await readJson(req);
  const {
    eventSlug,
    businessName,
    vendorName,
    email,
    phone,
    category,
    setup = "",
    note = "",
    preferences,
  } = body;

  const event = await Event.findOne({ slug: eventSlug }).populate("organizer");
  if (!event) throw notFound("Event not found");
  if (!event.published || event.organizer?.status === "suspended")
    throw conflict("This event is not accepting applications");

  if (!businessName?.trim()) throw badRequest("Business name is required");
  if (!vendorName?.trim()) throw badRequest("Contact person is required");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || ""))
    throw badRequest("A valid email is required");
  if (String(phone || "").replace(/\D/g, "").length < 10)
    throw badRequest("A 10-digit phone number is required");

  if (!Array.isArray(preferences) || preferences.length !== 3)
    throw badRequest("Choose exactly 3 stall preferences");
  if (new Set(preferences).size !== 3)
    throw badRequest("Your three preferences must be different stalls");
  for (const id of preferences) {
    if (!/^[A-H]-\d+$/.test(id) || !isValidStallId(event.layout, id))
      throw badRequest(`${id} is not a stall on this ground`);
  }

  const duplicate = await Application.findOne({
    event: event._id,
    vendor: user._id,
    status: "pending",
    preferences: { $all: preferences, $size: 3 },
  }).lean();
  if (duplicate)
    throw conflict(
      "You already have a pending application with these exact preferences"
    );

  const booked = await bookedSet(event._id);
  if (preferences.every((id) => booked.has(id)))
    throw conflict(
      "All three of those stalls are already taken — pick from the open ones"
    );

  const app = await Application.create({
    code: code(),
    event: event._id,
    vendor: user._id,
    vendorName: vendorName.trim(),
    businessName: businessName.trim(),
    category: category || event.categories?.[0] || "General",
    email,
    phone,
    setup,
    note,
    preferences,
    status: "pending",
    submittedAt: new Date(),
  });

  return created({ application: applicationDTO({ ...app.toObject(), event }) });
});
