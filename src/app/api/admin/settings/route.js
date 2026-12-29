import Settings, { getSettings } from "@/models/settings.model";
import { badRequest, handler, ok, readJson } from "@/lib/server/api";
import { requirePermission } from "@/lib/server/rbac";
import { settingsDTO } from "@/lib/server/serialize";

export const dynamic = "force-dynamic";

/** GET /api/admin/settings */
export const GET = handler(async (req) => {
  await requirePermission(req, "admin:access");
  return ok({ settings: settingsDTO(await getSettings()) });
});

/** PATCH /api/admin/settings — partial update with range validation */
export const PATCH = handler(async (req) => {
  await requirePermission(req, "admin:access");
  const body = await readJson(req);
  const patch = {};

  const strings = ["siteName", "tagline", "supportEmail", "supportPhone"];
  for (const k of strings) if (typeof body[k] === "string") patch[k] = body[k].trim();

  if (body.commissionPct !== undefined) {
    const n = Number(body.commissionPct);
    if (!(n >= 0 && n <= 30)) throw badRequest("commissionPct must be 0–30");
    patch.commissionPct = n;
  }
  if (body.gstPct !== undefined) {
    const n = Number(body.gstPct);
    if (!(n >= 0 && n <= 28)) throw badRequest("gstPct must be 0–28");
    patch.gstPct = n;
  }
  if (body.categories !== undefined) {
    if (!Array.isArray(body.categories)) throw badRequest("categories must be an array");
    patch.categories = body.categories.map((c) => String(c).trim()).filter(Boolean);
  }
  if (body.announcement !== undefined) {
    patch.announcement = {
      enabled: !!body.announcement.enabled,
      text: String(body.announcement.text || ""),
    };
  }
  for (const k of ["allowOrganizerSignup", "autoVerifyOrganizers", "maintenanceMode"])
    if (body[k] !== undefined) patch[k] = !!body[k];

  await getSettings(); // ensure the singleton exists
  const updated = await Settings.findOneAndUpdate(
    { key: "site" },
    { $set: patch },
    { new: true }
  );

  return ok({ settings: settingsDTO(updated) });
});
