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
  const others = await User.findCandidates(req.user);
  const open = await Circle.find({ "members.user": req.user._id, status: { $ne: "rejected" } });
  const key = (members) => members.map((m) => String(m.user._id)).sort().join();
  const taken = new Set(open.map((c) => key(c.members)));

  const suggestions = findCircles(req.user, others)
    .filter((members) => !taken.has(key(members)))
    .slice(0, 20)
    .map((members) => ({ members: members.map((m) => ({ user: publicUser(m.user), skill: m.skill })) }));
  res.json(suggestions);
});

// Get my circles (emails hidden until everyone accepts)
router.get("/", auth, async (req, res) => {
  const circles = await Circle.find({ "members.user": req.userId })
    .populate("members.user", "name department email")
    .sort({ createdAt: -1 });

  const result = circles.map((c) => {
    const obj = c.toObject();
    if (obj.status !== "accepted") obj.members.forEach((m) => m.user && delete m.user.email);
    return obj;
  });
  res.json(result);
});

// Start a circle: users = [who I teach, who teaches me]
router.post("/", auth, async (req, res) => {
  const { users } = req.body;
  if (!Array.isArray(users) || users.length !== 2 || !users.every((id) => mongoose.isObjectIdOrHexString(id)))
    return res.status(400).json({ message: "Invalid users" });

  const others = await User.find({ ...User.visibleTo(req.user), _id: { $in: users, $ne: req.user._id } });
  const members = findCircles(req.user, others).find(
    (c) => c[1].user.id === users[0] && c[2].user.id === users[1]
  );
  if (!members) return res.status(400).json({ message: "These skills no longer form a circle" });

  const ids = members.map((m) => m.user._id);
  const duplicate = await Circle.findOne({ "members.user": { $all: ids }, status: { $ne: "rejected" } });
  if (duplicate) return res.status(409).json({ message: "This circle already exists" });

  const circle = await Circle.create({
    members: members.map((m, i) => ({ user: m.user._id, skill: m.skill, accepted: i === 0 })),
  });
  res.status(201).json(circle);
});

// Accept or reject (any member, while the circle is pending)
router.patch("/:id", auth, async (req, res) => {
  const { status } = req.body;
  if (!["accepted", "rejected"].includes(status))
    return res.status(400).json({ message: "Status must be accepted or rejected" });

  // Change and read back in one step. If two members accept at the same moment, the later one
  // gets a copy with both answers, so the circle always closes.
  const circle = await Circle.findOneAndUpdate(
    { _id: req.params.id, status: "pending", "members.user": req.userId },
    { $set: status === "rejected" ? { status } : { "members.$.accepted": true } },
    { returnDocument: "after" }
  );
  if (!circle) return res.status(404).json({ message: "Circle not found or already closed" });

  if (circle.status === "pending" && circle.members.every((m) => m.accepted))
    await Circle.updateOne({ _id: circle._id, status: "pending" }, { status: "accepted" });
  res.json({ message: "Saved" });
});

module.exports = router;
