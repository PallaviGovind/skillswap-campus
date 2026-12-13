const mongoose = require("mongoose");

const swapSchema = new mongoose.Schema(
  {
    from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    offerSkill: { type: String, required: [true, "Offer skill required"], lowercase: true, trim: true },
    wantSkill: { type: String, required: [true, "Wanted skill required"], lowercase: true, trim: true },
    message: { type: String, maxlength: [300, "Message is too long"] },
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SwapRequest", swapSchema);
