const mongoose = require("mongoose");

const { Schema } = mongoose;

const historyItemSchema = new Schema(
  {
    id: { type: String, required: true }, // barcode (or scan key)
    name: { type: String, default: "Unknown Product" },
    score: { type: Number, default: 0 },
    tag: {
      type: String,
      enum: ["EAT", "LIMIT", "AVOID"],
      default: "LIMIT",
    },
    calories: { type: Schema.Types.Mixed, default: "N/A" },
    image: { type: String, default: "" },
    consumed: { type: Boolean, default: false },
    consumedAt: { type: Number, default: null }, // ms epoch when marked consumed
    timestamp: { type: Number, required: true }, // ms epoch when scanned
    matchedAllergens: { type: [String], default: [] },
    origin: {
      type: String,
      enum: ["scan", "catalog"],
      default: "scan",
    },
    catalogMeta: { type: Schema.Types.Mixed, default: undefined },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    deviceId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: { type: String, default: "" },
    email: {
      type: String,
      default: "",
      lowercase: true,
      trim: true,
    },
    allergies: { type: [String], default: [] },
    history: { type: [historyItemSchema], default: [] },
    passwordHash: { type: String, select: false, default: "" },
    registeredAt: { type: Date, default: null },
  },
  { timestamps: true },
);

userSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.passwordHash;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
