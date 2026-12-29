/** Shape DB documents into the exact payloads the frontend already understands.
 *  Raw Mongo ids are never exposed: `_id` fields are omitted and every id
 *  reference is encoded via publicId.encodeId (see publicId.js). */
import { encodeId } from "@/lib/server/publicId";

export function eventDTO(event, organizer) {
  const org = organizer || event.organizer;
  const orgObj = org && typeof org === "object" ? org : null;
  return {
    id: event.slug,
    name: event.name,
    tagline: event.tagline,
    category: event.category,
    city: event.city,
    venue: event.venue,
    address: event.address,
    startDate: toDay(event.startDate),
    endDate: toDay(event.endDate),
    gatesOpen: event.gatesOpen,
    image: event.image,
    accent: event.accent,
    footfall: event.footfall,
    published: event.published,
    featured: event.featured,
    organizerId: encodeId(orgObj ? orgObj._id : event.organizer),
    categories: event.categories,
    about: event.about,
    attractions: event.attractions,
    perks: event.perks,
    layout: event.layout,
    organizer: orgObj
      ? {
          id: encodeId(orgObj._id),
          name: orgObj.name,
          eventsHosted: orgObj.eventsHosted,
          rating: orgObj.rating,
          verified: orgObj.verified,
        }
      : undefined,
  };
}

export const applicationDTO = (app) => ({
  id: app.code,
  eventId: app.event?.slug || encodeId(app.event),
  eventName: app.event?.name,
  vendorId: encodeId(app.vendor?._id || app.vendor),
  vendorName: app.vendorName,
  businessName: app.businessName,
  category: app.category,
  email: app.email,
  phone: app.phone,
  setup: app.setup,
  note: app.note,
  preferences: app.preferences,
  status: app.status,
  allottedStallId: app.allottedStallId,
  submittedAt: toDay(app.submittedAt),
  decidedAt: app.decidedAt ? toDay(app.decidedAt) : null,
});

export const organizerDTO = (o) => ({
  id: encodeId(o._id),
  name: o.name,
  contact: o.contact,
  email: o.email,
  phone: o.phone,
  city: o.city,
  about: o.about,
  rating: o.rating,
  eventsHosted: o.eventsHosted,
  verified: o.verified,
  status: o.status,
  joinedAt: toDay(o.joinedAt),
});

export const settingsDTO = (s) => ({
  siteName: s.siteName,
  tagline: s.tagline,
  supportEmail: s.supportEmail,
  supportPhone: s.supportPhone,
  commissionPct: s.commissionPct,
  gstPct: s.gstPct,
  announcement: {
    enabled: s.announcement?.enabled ?? false,
    text: s.announcement?.text ?? "",
  },
  categories: s.categories,
  allowOrganizerSignup: s.allowOrganizerSignup,
  autoVerifyOrganizers: s.autoVerifyOrganizers,
  maintenanceMode: s.maintenanceMode,
});

export const userDTO = (u) => ({
  id: encodeId(u._id),
  role: u.role,
  name: u.name,
  email: u.email,
  phone: u.phone,
  organizerId: u.organizer ? encodeId(u.organizer) : null,
});

function toDay(d) {
  if (!d) return null;
  return new Date(d).toISOString().slice(0, 10);
}
