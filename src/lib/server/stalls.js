import Booking from "@/models/booking.model";
import { badRequest } from "@/lib/server/api";

/* Stalls are DERIVED from the layout, never stored. Zone "A" with
   rows:2, cols:6 yields A-1 … A-12 (left→right, top→bottom). */

export function buildStallIds(layout) {
  const ids = [];
  for (const zone of layout?.zones || []) {
    const total = zone.rows * zone.cols;
    for (let i = 1; i <= total; i++) ids.push(`${zone.id}-${i}`);
  }
  return ids;
}

export const isValidStallId = (layout, stallId) => {
  const zone = (layout?.zones || []).find((z) => stallId.startsWith(`${z.id}-`));
  if (!zone) return false;
  const num = Number(stallId.slice(zone.id.length + 1));
  return Number.isInteger(num) && num >= 1 && num <= zone.rows * zone.cols;
};

export const zoneOf = (layout, stallId) =>
  (layout?.zones || []).find((z) => stallId.startsWith(`${z.id}-`)) || null;

export const priceOf = (layout, stallId) => zoneOf(layout, stallId)?.price ?? 0;

/** Set of stall ids already booked for an event. */
export async function bookedSet(eventId, session) {
  const q = Booking.find({ event: eventId }).select("stallId").lean();
  if (session) q.session(session);
  return new Set((await q).map((b) => b.stallId));
}

/** Availability payload shared by the public and organizer endpoints. */
export async function availability(event) {
  const booked = await bookedSet(event._id);
  const layout = event.layout;

  const statuses = {};
  for (const id of buildStallIds(layout))
    statuses[id] = booked.has(id) ? "booked" : "available";

  const zones = (layout.zones || []).map((z) => {
    const total = z.rows * z.cols;
    let taken = 0;
    for (let i = 1; i <= total; i++)
      if (booked.has(`${z.id}-${i}`)) taken++;
    return {
      ...(z.toObject?.() ?? z),
      total,
      left: total - taken,
    };
  });

  const total = zones.reduce((a, z) => a + z.total, 0);
  const left = zones.reduce((a, z) => a + z.left, 0);
  const revenue = zones.reduce((a, z) => a + (z.total - z.left) * z.price, 0);

  return {
    statuses,
    zones,
    stats: { total, left, bookedCount: total - left, revenue },
  };
}

/* ------------------------------------------------------------------ */
/*  Layout validation (server-side — never trust the client)           */
/* ------------------------------------------------------------------ */

const overlaps = (a, b) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** A zone's visual footprint includes its 2-row header/padding. */
const zoneRect = (z) => ({ x: z.x, y: z.y, w: z.w, h: z.rows + 2 });

export function validateLayout(layout) {
  if (!layout || typeof layout !== "object")
    throw badRequest("A ground layout is required");

  const canvas = {
    cols: layout.canvas?.cols || 24,
    rows: layout.canvas?.rows || 17,
  };
  const zones = layout.zones || [];
  const features = layout.features || [];

  if (zones.length === 0)
    throw badRequest("Add at least one stall zone — vendors can't book an empty ground");

  if (!features.some((f) => f.type === "entry" || f.type === "exit"))
    throw badRequest("Mark at least one entry or exit gate");

  const ids = new Set();
  for (const z of zones) {
    if (!/^[A-H]$/.test(z.id))
      throw badRequest(`Zone id "${z.id}" must be a single letter A–H`);
    if (ids.has(z.id)) throw badRequest(`Duplicate zone id "${z.id}"`);
    ids.add(z.id);
    if (!(z.price >= 500)) throw badRequest(`Zone ${z.id} needs a price of ₹500 or more`);
    if (!(z.rows >= 1 && z.rows <= 6)) throw badRequest(`Zone ${z.id}: rows must be 1–6`);
    if (!(z.cols >= 2 && z.cols <= 10)) throw badRequest(`Zone ${z.id}: columns must be 2–10`);
  }

  const rects = [
    ...features.map((f, i) => ({ key: `${f.type} "${f.label}"`, x: f.x, y: f.y, w: f.w, h: f.h, i })),
    ...zones.map((z) => ({ key: `zone ${z.id}`, ...zoneRect(z) })),
  ];

  for (const r of rects) {
    if (r.x < 0 || r.y < 0 || r.x + r.w > canvas.cols || r.y + r.h > canvas.rows)
      throw badRequest(`${r.key} falls outside the ${canvas.cols}×${canvas.rows} ground`);
  }

  for (let i = 0; i < rects.length; i++)
    for (let j = i + 1; j < rects.length; j++)
      if (overlaps(rects[i], rects[j]))
        throw badRequest(`${rects[i].key} overlaps ${rects[j].key}`);

  return { canvas, features, zones };
}
