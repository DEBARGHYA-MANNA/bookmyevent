import Application from "@/models/application.model";
import Booking from "@/models/booking.model";
import Event from "@/models/event.model";
import { withTransaction } from "@/lib/server/mongoose";
import { conflict, forbidden, notFound } from "@/lib/server/api";
import { availability, bookedSet, isValidStallId, priceOf } from "@/lib/server/stalls";

/**
 * THE core rule of the product.
 *
 * On approval we walk the vendor's three preferences IN RANK ORDER and allot
 * the first one still free. If all three are gone the application becomes an
 * "offer" (never a rejection) and the vendor picks any remaining stall.
 *
 * Race safety: the booking insert is guarded by a unique index on
 * { event, stallId }. If a competing approval wins the stall between our read
 * and our write, Mongo throws E11000 and we retry — so a stall can never be
 * handed to two vendors.
 */

const MAX_ATTEMPTS = 3;

export async function approveApplication(applicationId, organizerId) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await attemptApprove(applicationId, organizerId);
    } catch (err) {
      if (err?.code === 11000 && attempt < MAX_ATTEMPTS) continue;
      if (err?.code === 11000)
        throw conflict("That stall was just taken — please retry.");
      throw err;
    }
  }
}

async function attemptApprove(applicationId, organizerId) {
  return withTransaction(async (session) => {
    const app = await Application.findById(applicationId).session(session);
    if (!app) throw notFound("Application not found");
    if (app.status !== "pending")
      throw conflict(`This application is already ${app.status}`);

    const event = await Event.findById(app.event).session(session);
    if (!event) throw notFound("Event not found");
    if (organizerId && String(event.organizer) !== String(organizerId))
      throw forbidden("This application belongs to another organizer's event");

    const booked = await bookedSet(event._id, session);
    const stallId = app.preferences.find((id) => !booked.has(id)) || null;

    if (!stallId) {
      // All three preferences gone → let the vendor choose from what's left.
      app.status = "offer";
      app.decidedAt = new Date();
      await app.save({ session });
      return { application: app.toJSON(), allotted: null };
    }

    await Booking.create(
      [
        {
          event: event._id,
          stallId,
          application: app._id,
          vendor: app.vendor,
          price: priceOf(event.layout, stallId),
        },
      ],
      session ? { session } : undefined
    );

    app.status = "approved";
    app.allottedStallId = stallId;
    app.decidedAt = new Date();
    await app.save({ session });

    return { application: app.toJSON(), allotted: stallId };
  });
}

/** Resolve an "offer": the vendor picks any stall that is still open. */
export async function chooseStall(applicationId, stallId, vendorId) {
  try {
    return await withTransaction(async (session) => {
      const app = await Application.findById(applicationId).session(session);
      if (!app) throw notFound("Application not found");
      if (String(app.vendor) !== String(vendorId))
        throw forbidden("This application belongs to another vendor");
      if (app.status !== "offer")
        throw conflict("Only applications with an open offer can pick a stall");

      const event = await Event.findById(app.event).session(session);
      if (!event) throw notFound("Event not found");

      if (!isValidStallId(event.layout, stallId))
        throw conflict(`${stallId} is not a stall on this ground`);

      const booked = await bookedSet(event._id, session);
      if (booked.has(stallId)) throw conflict(`${stallId} is already taken`);

      await Booking.create(
        [
          {
            event: event._id,
            stallId,
            application: app._id,
            vendor: app.vendor,
            price: priceOf(event.layout, stallId),
          },
        ],
        session ? { session } : undefined
      );

      app.status = "approved";
      app.allottedStallId = stallId;
      app.decidedAt = new Date();
      await app.save({ session });

      return { application: app.toJSON(), allotted: stallId };
    });
  } catch (err) {
    if (err?.code === 11000)
      throw conflict(`${stallId} was just taken — pick another stall.`);
    throw err;
  }
}

export async function rejectApplication(applicationId, organizerId) {
  const app = await Application.findById(applicationId);
  if (!app) throw notFound("Application not found");
  if (app.status !== "pending")
    throw conflict(`This application is already ${app.status}`);

  const event = await Event.findById(app.event);
  if (organizerId && String(event?.organizer) !== String(organizerId))
    throw forbidden("This application belongs to another organizer's event");

  app.status = "rejected";
  app.decidedAt = new Date();
  await app.save();
  return { application: app.toJSON() };
}

/** Fresh availability for an event id (used in approve/choose responses). */
export async function availabilityFor(eventId) {
  const event = await Event.findById(eventId).lean();
  return event ? availability(event) : null;
}
