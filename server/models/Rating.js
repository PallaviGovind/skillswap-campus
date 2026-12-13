const mongoose = require("mongoose");
const User = require("./User");

const ratingSchema = new mongoose.Schema(
  {
    swap: { type: mongoose.Schema.Types.ObjectId, ref: "SwapRequest", required: true },
    from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    stars: {
      type: Number,
      required: [true, "Choose 1 to 5 stars"],
      enum: { values: [1, 2, 3, 4, 5], message: "Choose 1 to 5 stars" },
    },
    review: { type: String, trim: true, maxlength: [200, "Review is too long"] },
  },
  { timestamps: true }
);

// Each person can rate a swap only once
ratingSchema.index({ swap: 1, from: 1 }, { unique: true });

// Calculates a student's average again and saves it on their profile,
// so showing matches does not need to read every rating
ratingSchema.statics.updateAverage = async function (userId) {
  const ratings = await this.find({ to: userId });
  const total = ratings.reduce((sum, r) => sum + r.stars, 0);
  await User.updateOne({ _id: userId }, { rating: total / ratings.length, ratingCount: ratings.length });
};

module.exports = mongoose.model("Rating", ratingSchema);
