const express = require("express");
const Rating = require("../models/Rating");
const User = require("../models/User");
const auth = require("../middleware/auth");

const router = express.Router();

const isWordList = (value) => Array.isArray(value) && value.every((word) => typeof word === "string");

// MATCHING ALGORITHM: how well does another student fit me?
const compare = (me, other) => {
  const theyTeachMe = other.skillsOffered.filter((s) => me.skillsWanted.includes(s));
  const iTeachThem = other.skillsWanted.filter((s) => me.skillsOffered.includes(s));
  const shared = theyTeachMe.length + iTeachThem.length;
  const type = theyTeachMe.length && iTeachThem.length ? "perfect" : shared ? "partial" : "none";

  // 2 points for each shared skill, 5 more if the swap works both ways,
  // and up to 1 more for good ratings (an average of 5 stars gives 1 point)
  const score = shared ? shared * 2 + (type === "perfect" ? 5 : 0) + other.rating / 5 : 0;
  // For the ring on the notice: 10 points or more is a full ring
  const percent = Math.min(100, Math.round(score * 10));

  return { user: other, theyTeachMe, iTeachThem, type, score, percent };
};

const compareAll = (me, others) => others.map((other) => compare(me, other)).sort((a, b) => b.score - a.score);

// Get my profile
router.get("/me", auth, (req, res) => res.json(req.user));

// Update my profile and skills
router.put("/me", auth, async (req, res) => {
  for (const field of ["skillsOffered", "skillsWanted"]) {
    if (req.body[field] !== undefined && !isWordList(req.body[field]))
      return res.status(400).json({ message: "Skills must be a list of words" });
  }

  const allowed = ["name", "department", "bio", "skillsOffered", "skillsWanted"];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  });
  await req.user.save();
  res.json(req.user);
});

// Students who share a skill with me, best match first
router.get("/matches", auth, async (req, res) => {
  const others = await User.findCandidates(req.user).select("-password -email");
  res.json(compareAll(req.user, others));
});

// Browse all students. ?skill=rea finds part of a word, ?show=teaches or ?show=wants narrows it down.
// shortcut: returns the first 60 students, add pages when the campus has more
router.get("/", auth, async (req, res) => {
  const { skill = "", show = "all" } = req.query;
  if (typeof skill !== "string" || skill.length > 40 || !["all", "teaches", "wants"].includes(show))
    return res.status(400).json({ message: "Invalid search" });

  // Put a \ before characters like + and ., so a search for "c++" means exactly that
  const word = { $regex: skill.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") };
  const teaches = { skillsOffered: word };
  const wants = { skillsWanted: word };

  const students = await User.find({
    ...User.visibleTo(req.user),
    _id: { $ne: req.user._id },
    $or: show === "teaches" ? [teaches] : show === "wants" ? [wants] : [teaches, wants],
  })
    .select("-password -email")
    .sort({ name: 1 })
    .limit(60);
  res.json(compareAll(req.user, students));
});

// Reviews that other students wrote about someone
router.get("/:id/reviews", auth, async (req, res) => {
  const person = await User.findOne({ ...User.visibleTo(req.user), _id: req.params.id });
  if (!person) return res.status(404).json({ message: "User not found" });

  const reviews = await Rating.find({ to: person._id })
    .select("stars review from")
    .populate("from", "name")
    .sort({ createdAt: -1 })
    .limit(20);
  res.json(reviews);
});

module.exports = router;
