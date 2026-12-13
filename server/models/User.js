const mongoose = require("mongoose");

// Clean skills: lowercase, trim spaces, remove empty and duplicate entries
const normalize = (arr) =>
  [...new Set((arr || []).map((s) => s.trim().toLowerCase()).filter(Boolean))];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email"],
    },
    password: { type: String, required: true },
    department: { type: String, trim: true },
    bio: { type: String, maxlength: [300, "Bio too long"] },
    skillsOffered: { type: [String], set: normalize },
    skillsWanted: { type: [String], set: normalize },
    demo: Boolean, // sample account, only set by seed.js
  },
  { timestamps: true }
);

// People who share a skill with me. Demo and real accounts are never shown to each other.
userSchema.statics.findCandidates = function (me) {
  return this.find({
    _id: { $ne: me._id },
    demo: me.demo ? true : { $ne: true },
    $or: [
      { skillsOffered: { $in: me.skillsWanted } },
      { skillsWanted: { $in: me.skillsOffered } },
    ],
  });
};

module.exports = mongoose.model("User", userSchema);