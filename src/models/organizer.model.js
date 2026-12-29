import { mongoose } from "@/lib/server/mongoose";

const { Schema, models, model } = mongoose;

const organizerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    contact: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    city: { type: String, default: "Kolkata", trim: true },
    about: { type: String, default: "" },
    rating: { type: Number, default: null, min: 0, max: 5 },
    eventsHosted: { type: Number, default: 0, min: 0 },
    verified: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
      index: true,
    },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default models.Organizer || model("Organizer", organizerSchema);
