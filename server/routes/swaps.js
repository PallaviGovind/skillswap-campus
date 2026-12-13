const express = require("express");
const mongoose = require("mongoose");
const SwapRequest = require("../models/SwapRequest");
const User = require("../models/User");
const auth = require("../middleware/auth");

const router = express.Router();

// Send a swap request
router.post("/", auth, async (req, res) => {
  try {
    const { to, offerSkill, wantSkill, message } = req.body;
    if (!mongoose.Types.ObjectId.isValid(to))
      return res.status(400).json({ message: "Invalid user" });
    if (to === req.userId)
      return res.status(400).json({ message: "You cannot send a request to yourself" });

    const receiver = await User.findById(to);
    if (!receiver) return res.status(404).json({ message: "User not found" });

    const duplicate = await SwapRequest.findOne({ from: req.userId, to, status: "pending" });
    if (duplicate) return res.status(409).json({ message: "You already sent a request to this person" });

    const swap = await SwapRequest.create({ from: req.userId, to, offerSkill, wantSkill, message });
    res.status(201).json(swap);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Get my sent + received requests (emails hidden until accepted)
router.get("/", auth, async (req, res) => {
  try {
    const swaps = await SwapRequest.find({ $or: [{ from: req.userId }, { to: req.userId }] })
      .populate("from", "name department email")
      .populate("to", "name department email")
      .sort({ createdAt: -1 });

    const result = swaps.map((s) => {
      const obj = s.toObject();
      if (obj.status !== "accepted") {
        if (obj.from) delete obj.from.email;
        if (obj.to) delete obj.to.email;
      }
      return obj;
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: "Could not load requests" });
  }
});

// Accept or reject (only the receiver can)
router.patch("/:id", auth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["accepted", "rejected"].includes(status))
      return res.status(400).json({ message: "Status must be accepted or rejected" });
    if (!mongoose.Types.ObjectId.isValid(req.params.id))
      return res.status(400).json({ message: "Invalid request id" });

    const swap = await SwapRequest.findById(req.params.id);
    if (!swap) return res.status(404).json({ message: "Request not found" });
    if (swap.to.toString() !== req.userId)
      return res.status(403).json({ message: "Only the receiver can respond" });
    if (swap.status !== "pending")
      return res.status(400).json({ message: "Request already answered" });

    swap.status = status;
    await swap.save();
    res.json(swap);
  } catch (err) {
    res.status(500).json({ message: "Could not update request" });
  }
});

module.exports = router;