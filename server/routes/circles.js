const express = require("express");
const mongoose = require("mongoose");
const Circle = require("../models/Circle");
const User = require("../models/User");
const auth = require("../middleware/auth");
const findCircles = require("../findCircles");

const router = express.Router();

const publicUser = ({ _id, name, department }) => ({ _id, name, department });

// Circles I could start
router.get("/suggestions", auth, async (req, res) => {
  try {
    const me = await User.findById(req.userId);
    if (!me) return res.status(404).json({ message: "User not found" });

    const others = await User.findCandidates(me);
    const open = await Circle.find({ "members.user": me._id, status: { $ne: "rejected" } });
    const key = (members) => members.map((m) => String(m.user._id)).sort().join();
    const taken = new Set(open.map((c) => key(c.members)));

    const suggestions = findCircles(me, others)
      .filter((members) => !taken.has(key(members)))
      .slice(0, 20)
      .map((members) => ({ members: members.map((m) => ({ user: publicUser(m.user), skill: m.skill })) }));
    res.json(suggestions);
  } catch (err) {
    res.status(500).json({ message: "Could not find circles" });
  }
});

// Get my circles (emails hidden until everyone accepts)
router.get("/", auth, async (req, res) => {
  try {
    const circles = await Circle.find({ "members.user": req.userId })
      .populate("members.user", "name department email")
      .sort({ createdAt: -1 });

    const result = circles.map((c) => {
      const obj = c.toObject();
      if (obj.status !== "accepted") obj.members.forEach((m) => m.user && delete m.user.email);
      return obj;
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: "Could not load circles" });
  }
});

// Start a circle: users = [who I teach, who teaches me]
router.post("/", auth, async (req, res) => {
  try {
    const { users } = req.body;
    if (!Array.isArray(users) || users.length !== 2 || !users.every((id) => mongoose.isObjectIdOrHexString(id)))
      return res.status(400).json({ message: "Invalid users" });

    const me = await User.findById(req.userId);
    if (!me) return res.status(404).json({ message: "User not found" });

    const others = await User.find({ _id: { $in: users, $ne: me._id } });
    const members = findCircles(me, others).find((c) => c[1].user.id === users[0] && c[2].user.id === users[1]);
    if (!members) return res.status(400).json({ message: "These skills no longer form a circle" });

    const ids = members.map((m) => m.user._id);
    const duplicate = await Circle.findOne({ "members.user": { $all: ids }, status: { $ne: "rejected" } });
    if (duplicate) return res.status(409).json({ message: "This circle already exists" });

    const circle = await Circle.create({
      members: members.map((m, i) => ({ user: m.user._id, skill: m.skill, accepted: i === 0 })),
    });
    res.status(201).json(circle);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Accept or reject (any member, while the circle is pending)
router.patch("/:id", auth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["accepted", "rejected"].includes(status))
      return res.status(400).json({ message: "Status must be accepted or rejected" });
    if (!mongoose.isObjectIdOrHexString(req.params.id))
      return res.status(400).json({ message: "Invalid circle id" });

    // Atomic update, so two members accepting at the same moment cannot overwrite each other
    const circle = await Circle.findOneAndUpdate(
      { _id: req.params.id, status: "pending", "members.user": req.userId },
      { $set: status === "rejected" ? { status } : { "members.$.accepted": true } },
      { returnDocument: "after" }
    );
    if (!circle) return res.status(404).json({ message: "Circle not found or already closed" });

    if (circle.status === "pending" && circle.members.every((m) => m.accepted))
      await Circle.updateOne({ _id: circle._id, status: "pending" }, { status: "accepted" });
    res.json({ message: "Saved" });
  } catch (err) {
    res.status(500).json({ message: "Could not update circle" });
  }
});

module.exports = router;
