import Organizer from "@/models/organizer.model";
import User from "@/models/user.model";
import { getSettings } from "@/models/settings.model";
import { badRequest, conflict, created, forbidden, handler, readJson } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { organizerDTO } from "@/lib/server/serialize";

export const dynamic = "force-dynamic";

/** POST /api/organizers/register — attach an organization to the signed-in user */
export const POST = handler(async (req) => {
  const user = await requirePermission(req, "organizers:registerProfile");
  const settings = await getSettings();
  if (!settings.allowOrganizerSignup)
    throw forbidden("Organizer registrations are currently closed");

  if (user.organizer) throw conflict("This account already has an organizer profile");

  const { name, contact, email, phone, city = "Kolkata", about = "" } =
    await readJson(req);

  if (!name?.trim() || name.trim().length < 3)
    throw badRequest("Organization name is required");
  if (!contact?.trim()) throw badRequest("Contact person is required");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || ""))
    throw badRequest("A valid email is required");
  if (String(phone || "").replace(/\D/g, "").length < 10)
    throw badRequest("A 10-digit phone number is required");

  const organizer = await Organizer.create({
    name: name.trim(),
    contact: contact.trim(),
    email,
    phone,
    city,
    about,
    rating: null,
    eventsHosted: 0,
    verified: !!settings.autoVerifyOrganizers,
    status: "active",
    joinedAt: new Date(),
  });

  await User.updateOne({ _id: user._id }, { $set: { organizer: organizer._id } });

  return created({ organizer: organizerDTO(organizer) });
});
