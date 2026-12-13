const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const app = express();
app.use(helmet()); // adds security headers to every answer
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" })); // only our website may call this API
app.use(express.json());
app.use((req, res, next) => {
  req.body ??= {}; // a request without a body gets an empty one, so routes can read fields safely
  next();
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));
app.use("/api/swaps", require("./routes/swaps"));
app.use("/api/circles", require("./routes/circles"));

app.use((req, res) => res.status(404).json({ message: "Route not found" }));
app.use(require("./middleware/errorHandler"));

module.exports = app;
