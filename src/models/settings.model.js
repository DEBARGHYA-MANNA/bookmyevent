import { mongoose } from "@/lib/server/mongoose";
import { SEED_SETTINGS } from "@/lib/data";

const { Schema, models, model } = mongoose;

const settingsSchema = new Schema(
  {
    key: { type: String, default: "site", unique: true },
    siteName: { type: String, default: "bookmyevent" },
    tagline: { type: String, default: "" },
    supportEmail: { type: String, default: "support@bookmyevent.in" },
    supportPhone: { type: String, default: "" },
    commissionPct: { type: Number, default: 8, min: 0, max: 30 },
    gstPct: { type: Number, default: 18, min: 0, max: 28 },
    announcement: {
      enabled: { type: Boolean, default: false },
      text: { type: String, default: "" },
    },
    categories: { type: [String], default: [] },
    allowOrganizerSignup: { type: Boolean, default: true },
    autoVerifyOrganizers: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Settings = models.Settings || model("Settings", settingsSchema);

/** Singleton accessor — creates the document from JSON defaults on first call. */
export async function getSettings() {
  const existing = await Settings.findOne({ key: "site" });
  if (existing) return existing;
  return Settings.create({ key: "site", ...SEED_SETTINGS });
}

export default Settings;
