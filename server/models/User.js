const mongoose = require("mongoose");

// Clean skills: lowercase, trim spaces, remove empty and duplicate entries
const normalize = (arr) =>
  [...new Set((arr || []).map((s) => s.trim().toLowerCase()).filter(Boolean))];

const skillList = {
  type: [String],
  set: normalize,
  validate: [
    (list) => list.length <= 15 && list.every((s) => s.length <= 40),
    "You can add up to 15 skills, each up to 40 letters",
  ],
};

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true, maxlength: [60, "Name is too long"] },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email"],
    },
    password: { type: String, required: true },
    department: { type: String, trim: true, maxlength: [60, "Department is too long"] },
    bio: { type: String, maxlength: [300, "Bio is too long"] },
    skillsOffered: skillList,
    skillsWanted: skillList,
    rating: { type: Number, default: 0 }, // average stars, updated by the Rating model
    ratingCount: { type: Number, default: 0 },
    demo: Boolean, // sample account, only set by seed.js
  },
  { timestamps: true }
);

// Demo accounts and real accounts never see each other
userSchema.statics.visibleTo = (me) => ({ demo: me.demo ? true : { $ne: true } });

// People who share a skill with me
userSchema.statics.findCandidates = function (me) {
  return this.find({
    ...this.visibleTo(me),
    _id: { $ne: me._id },
    $or: [
      { skillsOffered: { $in: me.skillsWanted } },
      { skillsWanted: { $in: me.skillsOffered } },
    ],
  });
};

module.exports = mongoose.model("User", userSchema);
