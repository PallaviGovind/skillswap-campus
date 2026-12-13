require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./app");

// Stop right away with a clear message if .env is not filled in
const missing = ["MONGO_URI", "JWT_SECRET"].filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing in server/.env: ${missing.join(", ")}. Copy .env.example to .env and fill it in.`);
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, (err) => {
      // Express 5 passes listen errors (e.g. port already in use) to this callback
      if (err) {
        console.error("Server failed to start:", err.message);
        process.exit(1);
      }
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => console.error("MongoDB connection failed:", err.message));
