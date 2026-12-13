const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Checks the login token, then puts the logged-in user on req.user for the route to use
module.exports = async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Please log in" });

  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
  } catch {
    return res.status(401).json({ message: "Session expired, please log in again" });
  }

  req.user = await User.findById(req.userId).select("-password");
  if (!req.user) return res.status(401).json({ message: "This account no longer exists" });
  next();
};
