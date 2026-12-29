/**
 * RBAC permission matrix — the single source of truth for what each role may
 * do. Imported by BOTH the server (`src/lib/server/rbac.js`, the authority)
 * and the client store/UI (hiding actions the role could never perform).
 *
 * This matrix answers "may this ROLE do this kind of action?". Ownership
 * ("may this user touch THIS event/application?") is checked separately in
 * route handlers/services — see `src/lib/server/rbac.js`.
 *
 * Roles:
 *  - admin     platform operator: everything under `admin:*`, plus event /
 *              application moderation on any organizer's resources.
 *  - organizer owns events + ground plans, reviews their applications.
 *  - vendor    applies to events and resolves their own offers.
 */

export const ROLES = ["admin", "organizer", "vendor"];

export const PERMISSIONS = {
  // vendor
  "applications:create": ["vendor"],
  "applications:read:own": ["vendor"],
  "applications:chooseStall": ["vendor"],
  // organizer (ownership checks still apply)
  "organizers:registerProfile": ["organizer"],
  "organizers:readOwn": ["organizer"],
  "events:create": ["organizer"],
  "events:update": ["organizer", "admin"],
  "events:delete": ["organizer", "admin"],
  "events:readApplications": ["organizer", "admin"],
  "applications:approve": ["organizer", "admin"],
  "applications:reject": ["organizer", "admin"],
  // admin
  "admin:access": ["admin"],
  "admin:manageOrganizers": ["admin"],
  "admin:manageEvents": ["admin"],
  "admin:manageSettings": ["admin"],
};

/** Role-level check. `permission` must exist in PERMISSIONS. */
export function can(role, permission) {
  if (!role || !permission) return false;
  return (PERMISSIONS[permission] || []).includes(role);
}

/** All permissions granted to a role (handy for UI/debug surfaces). */
export function permissionsFor(role) {
  return Object.keys(PERMISSIONS).filter((p) => can(role, p));
}
