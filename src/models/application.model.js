import { mongoose } from "@/lib/server/mongoose";

const { Schema, models, model } = mongoose;

const applicationSchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    event: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    vendor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    vendorName: { type: String, required: true, trim: true },
    businessName: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    setup: { type: String, default: "" },
    note: { type: String, default: "" },
    preferences: {
      type: [String],
      required: true,
      validate: {
        validator: (v) => v.length === 3 && new Set(v).size === 3,
        message: "Exactly 3 distinct stall preferences are required",
      },
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "offer"],
      default: "pending",
      index: true,
    },
    allottedStallId: { type: String, default: null },
    submittedAt: { type: Date, default: Date.now },
    decidedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

applicationSchema.index({ event: 1, status: 1 });

export default models.Application || model("Application", applicationSchema);
