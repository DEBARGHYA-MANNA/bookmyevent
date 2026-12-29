import Organizer from "@/models/organizer.model";
import { handler, ok } from "@/lib/server/api";
import { currentUser } from "@/lib/server/auth";
import { organizerDTO, userDTO } from "@/lib/server/serialize";

export const dynamic = "force-dynamic";

/** GET /api/auth/me → current user (+ organizer profile when applicable) */
export const GET = handler(async (req) => {
  const user = await currentUser(req);
  if (!user) return ok({ user: null, organizer: null });

  const organizer = user.organizer ? await Organizer.findById(user.organizer).lean() : null;

  return ok({
    user: userDTO(user),
    organizer: organizer ? organizerDTO(organizer) : null,
  });
});
