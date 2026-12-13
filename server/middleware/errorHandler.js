// Every error from every route ends up here, so all errors look the same: { message: "..." }
module.exports = (err, req, res, next) => {
  // Mongoose refused the input. Show the first problem in plain words.
  if (err.name === "ValidationError") {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ message: first.name === "CastError" ? `Invalid ${first.path}` : first.message });
  }
  // An id in the URL is not a real MongoDB id
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id" });
  // MongoDB refused a second copy of something that must be unique, such as an email
  if (err.code === 11000) return res.status(409).json({ message: "This already exists" });

  // Express sets err.status for bad requests, such as broken JSON. Anything else is our own bug.
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : "Server error" });
};
