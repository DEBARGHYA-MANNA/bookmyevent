import { mongoose } from "@/lib/server/mongoose";

const { Schema, models, model } = mongoose;

/* Ground-plan sub-schemas — authored on a 24 x 17 grid. */
const featureSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["stage", "entry", "exit", "attraction", "service"],
      required: true,
    },
    label: { type: String, required: true, trim: true },
    icon: { type: String, default: "Sparkles" },
    x: { type: Number, required: true, min: 0 },
    y: { type: Number, required: true, min: 0 },
    w: { type: Number, required: true, min: 1 },
    h: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const zoneSchema = new Schema(
  {
    id: { type: String, required: true, uppercase: true, match: /^[A-H]$/ },
    name: { type: String, required: true, trim: true },
    tier: {
      type: String,
      enum: ["Premium", "Prime", "Signature", "Standard", "Classic", "Value"],
      default: "Standard",
    },
    price: { type: Number, required: true, min: 500 },
    x: { type: Number, required: true, min: 0 },
    y: { type: Number, required: true, min: 0 },
    w: { type: Number, required: true, min: 1 },
    rows: { type: Number, required: true, min: 1, max: 6 },
    cols: { type: Number, required: true, min: 2, max: 10 },
  },
  { _id: false }
);

const eventSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    tagline: { type: String, default: "" },
    category: { type: String, required: true },
    city: { type: String, required: true },
    venue: { type: String, required: true },
    address: { type: String, default: "" },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    gatesOpen: { type: String, default: "10:00 AM onwards" },
    image: { type: String, default: "/images/hero.jpg" },
    accent: { type: String, default: "#F6A928" },
    footfall: { type: Number, default: 1000, min: 500 },
    published: { type: Boolean, default: true, index: true },
    featured: { type: Boolean, default: false },
    organizer: {
      type: Schema.Types.ObjectId,
      ref: "Organizer",
      required: true,
      index: true,
    },
    categories: { type: [String], default: [] },
    about: { type: String, default: "" },
    attractions: {
      type: [{ icon: String, name: String, desc: String, _id: false }],
      default: [],
    },
    perks: { type: [String], default: [] },
    layout: {
      canvas: {
        cols: { type: Number, default: 24 },
        rows: { type: Number, default: 17 },
      },
      features: { type: [featureSchema], default: [] },
      zones: { type: [zoneSchema], default: [] },
    },
  },
  { timestamps: true }
);

eventSchema.index({ published: 1, featured: -1, startDate: 1 });

export default models.Event || model("Event", eventSchema);
