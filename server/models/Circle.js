const mongoose = require("mongoose");

// Each member teaches `skill` to the next member; the last one teaches the first
const circleSchema = new mongoose.Schema(
  {
    members: [
      {
        _id: false,
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        skill: { type: String, required: true },
        accepted: { type: Boolean, default: false },
      },
    ],
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Circle", circleSchema);
