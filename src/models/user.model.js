import { mongoose } from "@/lib/server/mongoose";

const { Schema, models, model } = mongoose;

const userSchema = new Schema(
  {
    role: {
      type: String,
      enum: ["admin", "organizer", "vendor"],
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true, default: "" },
    organizer: { type: Schema.Types.ObjectId, ref: "Organizer", default: null },
  },
  { timestamps: true }
);

userSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

export default models.User || model("User", userSchema);
