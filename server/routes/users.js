const express = require("express");
const User = require("../models/User");
const auth = require("../middleware/auth");

const router = express.Router();

// Get my profile
router.get("/me", auth, async (req, res) => {
  const me = await User.findById(req.userId).select("-password");
  if (!me) return res.status(404).json({ message: "User not found" });
  res.json(me);
});

// Update my profile and skills
router.put("/me", auth, async (req, res) => {
  try {
    const me = await User.findById(req.userId);
    if (!me) return res.status(404).json({ message: "User not found" });

    const allowed = ["name", "department", "bio", "skillsOffered", "skillsWanted"];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) me[field] = req.body[field];
    });
    await me.save();

    const { password, ...rest } = me.toObject();
    res.json(rest);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// MATCHING ALGORITHM
router.get("/matches", auth, async (req, res) => {
  try {
    const me = await User.findById(req.userId);

    const others = await User.findCandidates(me).select("-password -email");

    const matches = others
      .map((u) => {
        const theyTeachMe = u.skillsOffered.filter((s) => me.skillsWanted.includes(s));
        const iTeachThem = u.skillsWanted.filter((s) => me.skillsOffered.includes(s));
        const type = theyTeachMe.length && iTeachThem.length ? "perfect" : "partial";
        const score = (theyTeachMe.length + iTeachThem.length) * 2 + (type === "perfect" ? 5 : 0);
        return { user: u, theyTeachMe, iTeachThem, type, score };
      })
      .sort((a, b) => b.score - a.score);

    res.json(matches);
  } catch (err) {
    res.status(500).json({ message: "Could not find matches" });
  }
});

module.exports = router;