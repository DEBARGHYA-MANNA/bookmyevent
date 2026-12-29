import events from "@/data/events.json";
import layouts from "@/data/layouts.json";
import applications from "@/data/applications.json";
import organizers from "@/data/organizers.json";
import settings from "@/data/settings.json";
import builder from "@/data/builder.json";

/* Seed collections (JSON files — swap these imports for API calls later). */
export const SEED_EVENTS = events;
export const SEED_LAYOUTS = layouts;
export const SEED_APPLICATIONS = applications;
export const SEED_ORGANIZERS = organizers;
export const SEED_SETTINGS = settings;

export const LOCATIONS = builder.locations;
export const TEMPLATES = builder.templates;
export const VENDOR_CATEGORIES = builder.vendorCategories;
export const DEFAULT_PERKS = builder.defaultPerks;
export const ACCENT_BY_CATEGORY = builder.accentByCategory;
export const IMAGE_BY_CATEGORY = builder.imageByCategory;

export const getSeedEvent = (id) => SEED_EVENTS.find((e) => e.id === id);
export const getSeedLayout = (id) => SEED_LAYOUTS[id];

/* ------------------------------------------------------------------ */
/*  Pure stall/layout helpers — every fn takes a layout object so it   */
/*  works for both seeded and user-created ground plans.               */
/* ------------------------------------------------------------------ */

export function buildStalls(layout, overrides = {}) {
  if (!layout) return [];
  const over = overrides.booked || {};
  const booked = new Set(overrides.seedBooked ?? layout.booked ?? []);
  const stalls = [];
  for (const zone of layout.zones) {
    const total = zone.rows * zone.cols;
    for (let i = 1; i <= total; i++) {
      const id = `${zone.id}-${i}`;
      stalls.push({
        id,
        num: i,
        zoneId: zone.id,
        status: over[id] || (booked.has(id) ? "booked" : "available"),
      });
    }
  }
  return stalls;
}

/** Normalize per-event overrides: { stallId: status } */
export function statusMap(layout, overrides = {}) {
  const map = {};
  for (const s of buildStalls(layout, overrides)) map[s.id] = s.status;
  return map;
}

export function zoneStats(layout, overrides = {}) {
  if (!layout) return [];
  const over = overrides.booked || {};
  const booked = new Set(overrides.seedBooked ?? layout.booked ?? []);
  return layout.zones.map((zone) => {
    const total = zone.rows * zone.cols;
    let taken = 0;
    for (let i = 1; i <= total; i++) {
      const id = `${zone.id}-${i}`;
      if (over[id] ? over[id] === "booked" : booked.has(id)) taken++;
    }
    return { ...zone, total, left: total - taken };
  });
}

export function eventStats(layout, overrides = {}) {
  const zones = zoneStats(layout, overrides);
  const total = zones.reduce((a, z) => a + z.total, 0);
  const left = zones.reduce((a, z) => a + z.left, 0);
  const bookedCount = total - left;
  const revenue = zones.reduce((a, z) => a + (z.total - z.left) * z.price, 0);
  return { total, left, bookedCount, revenue, zones };
}

export const stallZone = (layout, stallId) =>
  (layout?.zones || []).find((z) => stallId.startsWith(`${z.id}-`));

export const minPrice = (layout) =>
  layout?.zones?.length ? Math.min(...layout.zones.map((z) => z.price)) : 0;

export const totalStalls = (layout) =>
  (layout?.zones || []).reduce((a, z) => a + z.rows * z.cols, 0);

/** Pick the first preference that is still available; null when all are taken. */
export function allocate(preferences, layout, overrides = {}) {
  const map = statusMap(layout, overrides);
  return preferences.find((id) => map[id] === "available") || null;
}

/* ------------------------------------------------------------------ */
/*  Builder helpers                                                    */
/* ------------------------------------------------------------------ */

export function slugify(text) {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 36) || "event"
  );
}

export function blankLayout() {
  return { canvas: { cols: 24, rows: 17 }, features: [], zones: [] };
}

export const uid = (prefix) =>
  `${prefix}-${Math.random().toString(36).slice(2, 7)}`;
