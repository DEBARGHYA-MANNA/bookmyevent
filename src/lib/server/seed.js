import {
  SEED_APPLICATIONS,
  SEED_EVENTS,
  SEED_LAYOUTS,
  SEED_ORGANIZERS,
  SEED_SETTINGS,
} from "@/lib/data";
import Application from "@/models/application.model";
import Booking from "@/models/booking.model";
import Event from "@/models/event.model";
import Organizer from "@/models/organizer.model";
import Settings from "@/models/settings.model";
import User from "@/models/user.model";
import { hashPassword } from "@/lib/server/auth";
import { priceOf } from "@/lib/server/stalls";

export const DEMO_LOGINS = {
  admin: { email: "admin@bookmyevent.in", password: "Admin@123" },
  organizer: { email: "hello@addaevents.in", password: "Organizer@123" },
  organizer2: { email: "events@bengaltech.club", password: "Organizer@123" },
  vendor: { email: "vendor@demo.in", password: "Vendor@123" },
};

/**
 * Wipe + reseed every collection from the JSON fixtures so the API mirrors
 * the frontend demo exactly, including the two showcase allotment paths.
 */
export async function runSeed() {
  await Promise.all([
    User.deleteMany({}),
    Organizer.deleteMany({}),
    Event.deleteMany({}),
    Application.deleteMany({}),
    Booking.deleteMany({}),
    Settings.deleteMany({}),
  ]);

  await Settings.create({ key: "site", ...SEED_SETTINGS });

  /* organizers ---------------------------------------------------- */
  const orgByKey = {};
  for (const o of SEED_ORGANIZERS) {
    const doc = await Organizer.create({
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
      joinedAt: new Date(o.joinedAt),
    });
    orgByKey[o.id] = doc;
  }

  /* users --------------------------------------------------------- */
  const [adminPw, orgPw, vendorPw] = await Promise.all([
    hashPassword(DEMO_LOGINS.admin.password),
    hashPassword(DEMO_LOGINS.organizer.password),
    hashPassword(DEMO_LOGINS.vendor.password),
  ]);

  await User.create({
    role: "admin",
    name: "Platform Admin",
    email: DEMO_LOGINS.admin.email,
    passwordHash: adminPw,
    phone: "+913340002026",
  });

  for (const seed of SEED_ORGANIZERS) {
    const org = orgByKey[seed.id];
    await User.create({
      role: "organizer",
      name: seed.contact,
      email: seed.email,
      passwordHash: orgPw,
      phone: seed.phone,
      organizer: org._id,
    });
  }

  const vendor = await User.create({
    role: "vendor",
    name: "Demo Vendor",
    email: DEMO_LOGINS.vendor.email,
    passwordHash: vendorPw,
    phone: "9830000000",
  });

  /* events + layouts ---------------------------------------------- */
  const eventBySlug = {};
  for (const e of SEED_EVENTS) {
    const layout = SEED_LAYOUTS[e.id];
    const doc = await Event.create({
      slug: e.id,
      name: e.name,
      tagline: e.tagline,
      category: e.category,
      city: e.city,
      venue: e.venue,
      address: e.address,
      startDate: new Date(e.startDate),
      endDate: new Date(e.endDate),
      gatesOpen: e.gatesOpen,
      image: e.image,
      accent: e.accent,
      footfall: e.footfall,
      published: e.published !== false,
      featured: !!e.featured,
      organizer: orgByKey[e.organizerId]._id,
      categories: e.categories,
      about: e.about,
      attractions: e.attractions,
      perks: e.perks,
      layout: {
        canvas: layout.canvas,
        features: layout.features,
        zones: layout.zones,
      },
    });
    eventBySlug[e.id] = doc;

    // Pre-sold stalls from the fixture become real bookings.
    for (const stallId of layout.booked || []) {
      await Booking.create({
        event: doc._id,
        stallId,
        application: doc._id, // placeholder ref for pre-existing inventory
        vendor: vendor._id,
        price: priceOf(doc.layout, stallId),
      });
    }
  }

  /* applications --------------------------------------------------- */
  let created = 0;
  for (const a of SEED_APPLICATIONS) {
    const event = eventBySlug[a.eventId];
    if (!event) continue;

    const app = await Application.create({
      code: a.id,
      event: event._id,
      vendor: vendor._id,
      vendorName: a.vendorName,
      businessName: a.businessName,
      category: a.category,
      email: a.email,
      phone: a.phone,
      setup: a.setup,
      note: a.note,
      preferences: a.preferences,
      status: a.status,
      allottedStallId: a.allottedStallId,
      submittedAt: new Date(a.submittedAt),
      decidedAt: a.status === "pending" ? null : new Date(a.submittedAt),
    });
    created++;

    // Approved fixtures already occupy their stall (seeded in layout.booked),
    // so point that booking at the real application document.
    if (a.status === "approved" && a.allottedStallId) {
      await Booking.updateOne(
        { event: event._id, stallId: a.allottedStallId },
        { $set: { application: app._id, vendor: vendor._id } },
        { upsert: true }
      );
    }
  }

  const counts = {
    organizers: await Organizer.countDocuments(),
    users: await User.countDocuments(),
    events: await Event.countDocuments(),
    applications: created,
    bookings: await Booking.countDocuments(),
  };

  return { counts, logins: DEMO_LOGINS };
}
