import { mongoose } from "@/lib/server/mongoose";

const { Schema, models, model } = mongoose;

/**
 * One document per allotted stall.
 *
 * The unique compound index below is the authoritative guard against
 * double-booking: two concurrent approvals racing for the same stall mean one
 * insert wins and the other throws E11000, which the allotment service catches
 * and retries against the next free preference.
 */
const bookingSchema = new Schema(
  {
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    stallId: { type: String, required: true },
    application: { type: Schema.Types.ObjectId, ref: "Application", required: true },
    vendor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    price: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

bookingSchema.index({ event: 1, stallId: 1 }, { unique: true });

export default models.Booking || model("Booking", bookingSchema);
