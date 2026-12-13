const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));
app.use("/api/swaps", require("./routes/swaps"));
app.use("/api/circles", require("./routes/circles"));

app.use((req, res) => res.status(404).json({ message: "Route not found" }));

// Errors the routes did not handle themselves, such as malformed JSON
app.use((err, req, res, next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : "Server error" });
});

module.exports = app;
