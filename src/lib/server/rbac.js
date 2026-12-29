import { currentUser } from "@/lib/server/auth";
import { forbidden, unauthorized } from "@/lib/server/api";
import { can } from "@/lib/permissions";

/**
 * Server-side RBAC enforcement — the authority. Route handlers call
 * `requirePermission(req, "events:create")` etc.; the matrix itself lives in
 * `src/lib/permissions.js` (shared with the client for UX-only checks).
 *
 * Role permission ≠ ownership: e.g. any organizer may call approve, but the
 * allotment service still verifies the application's event belongs to the
 * caller. Both layers together make the checks in each route meaningful.
 */

/** Authenticated user holding AT LEAST ONE of `permissions`, else 401/403. */
export async function requirePermission(req, ...permissions) {
  const user = await currentUser(req);
  if (!user) throw unauthorized();
  if (!permissions.some((p) => can(user.role, p)))
    throw forbidden(
      `This action requires the ${permissions.join(" or ")} permission`
    );
  return user;
}

export const isAdmin = (user) => user?.role === "admin";

/** Does `user` own the organizer profile with this id? */
export const ownsOrganizer = (user, organizerProfileId) =>
  !!user?.organizer && String(user.organizer) === String(organizerProfileId);
