const express = require("express");
const mongoose = require("mongoose");
const Rating = require("../models/Rating");
const SwapRequest = require("../models/SwapRequest");
const User = require("../models/User");
const auth = require("../middleware/auth");

const router = express.Router();

// Send a swap request
router.post("/", auth, async (req, res) => {
  const { to, offerSkill, wantSkill, message } = req.body;
  if (!mongoose.isObjectIdOrHexString(to)) return res.status(400).json({ message: "Invalid user" });

  const receiver = await User.findOne({ ...User.visibleTo(req.user), _id: to });
  if (!receiver) return res.status(404).json({ message: "User not found" });
  if (receiver.id === req.userId)
    return res.status(400).json({ message: "You cannot send a request to yourself" });
  if (!req.user.skillsOffered.includes(offerSkill))
    return res.status(400).json({ message: "Offer a skill from your own profile" });
  if (!receiver.skillsOffered.includes(wantSkill))
    return res.status(400).json({ message: "This person does not teach that skill" });

  const duplicate = await SwapRequest.findOne({ from: req.userId, to, status: "pending" });
  if (duplicate) return res.status(409).json({ message: "You already sent a request to this person" });

  const swap = await SwapRequest.create({ from: req.userId, to, offerSkill, wantSkill, message });
  res.status(201).json(swap);
});

// Get my sent + received requests (emails hidden until accepted)
router.get("/", auth, async (req, res) => {
  const swaps = await SwapRequest.find({ $or: [{ from: req.userId }, { to: req.userId }] })
    .populate("from", "name department email")
    .populate("to", "name department email")
    .sort({ createdAt: -1 });
  const myRatings = await Rating.find({ from: req.userId });

  const result = swaps.map((s) => {
    const obj = s.toObject();
    if (obj.status !== "accepted") {
      if (obj.from) delete obj.from.email;
      if (obj.to) delete obj.to.email;
    }
    obj.myStars = myRatings.find((r) => r.swap.equals(s._id))?.stars; // empty until I rate this swap
    return obj;
  });
  res.json(result);
});

// Accept or reject (only the receiver can)
router.patch("/:id", auth, async (req, res) => {
  const { status } = req.body;
  if (!["accepted", "rejected"].includes(status))
    return res.status(400).json({ message: "Status must be accepted or rejected" });

  const swap = await SwapRequest.findById(req.params.id);
  if (!swap) return res.status(404).json({ message: "Request not found" });
  if (swap.to.toString() !== req.userId)
    return res.status(403).json({ message: "Only the receiver can respond" });
  if (swap.status !== "pending") return res.status(400).json({ message: "Request already answered" });

  swap.status = status;
  await swap.save();
  res.json(swap);
});

// Rate the other person, once, after the swap was accepted
router.post("/:id/rating", auth, async (req, res) => {
  const swap = await SwapRequest.findOne({
    _id: req.params.id,
    $or: [{ from: req.userId }, { to: req.userId }],
  });
  if (!swap) return res.status(404).json({ message: "Request not found" });
  if (swap.status !== "accepted")
    return res.status(400).json({ message: "You can rate a swap after it is accepted" });
  if (await Rating.exists({ swap: swap._id, from: req.userId }))
    return res.status(409).json({ message: "You already rated this swap" });

  const { stars, review } = req.body;
  const to = swap.from.equals(req.userId) ? swap.to : swap.from; // the other person
  const rating = await Rating.create({ swap: swap._id, from: req.userId, to, stars, review });
  await Rating.updateAverage(to);
  res.status(201).json(rating);
});

module.exports = router;
