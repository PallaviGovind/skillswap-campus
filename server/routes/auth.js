const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/User");

const router = express.Router();

// Stops password guessing: after 20 failed tries, that computer has to wait 15 minutes
// shortcut: counts by IP address, set "trust proxy" in app.js before running this behind a proxy
router.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    skipSuccessfulRequests: true,
    message: { message: "Too many failed attempts. Please try again in 15 minutes." },
  })
);

const isText = (value) => typeof value === "string" && value.trim() !== "";
const makeToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const safeUser = (user) => {
  const { password, ...rest } = user.toObject();
  return rest;
};

router.post("/register", async (req, res) => {
  const { name, email, password, department } = req.body;
  if (![name, email, password].every(isText))
    return res.status(400).json({ message: "Name, email and password are required" });
  if (password.length < 6 || password.length > 72)
    return res.status(400).json({ message: "Password must be 6 to 72 characters" }); // bcrypt reads only 72

  const exists = await User.findOne({ email: email.trim().toLowerCase() });
  if (exists) return res.status(409).json({ message: "Email already registered" });

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashed, department });
  res.status(201).json({ token: makeToken(user._id), user: safeUser(user) });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (![email, password].every(isText))
    return res.status(400).json({ message: "Email and password are required" });

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ message: "Wrong email or password" });

  res.json({ token: makeToken(user._id), user: safeUser(user) });
});

module.exports = router;
