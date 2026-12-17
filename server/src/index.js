require("dotenv").config();

const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");
const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const orderRoutes = require("./routes/orders");
const landRoutes = require("./routes/land");
const adminRoutes = require("./routes/admin");
const complaintRoutes = require("./routes/complaints");

const app = express();
const port = 7000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || " " }));
app.use(express.json({ limit: "1mb" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }), authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/land", landRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/complaints", complaintRoutes);
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.use((err, _req, res, _next) => {
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid resource identifier." });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "That value is already in use." });
  }
  console.error(err);
  return res.status(err.status || 500).json({
    message: err.status ? err.message : "Something went wrong. Please try again."
  });
});

mongoose.connect("mongodb+srv://shiva:12345@agritechcluster.mn6lhoc.mongodb.net/").then(() => console.log("Connected to MongoDB"))


  .then(() => app.listen(port, () => console.log(`AgriTech API listening on port ${port}`)))
  .catch((error) => {
    console.error("Could not connect to MongoDB:", error.message);
    process.exitCode = 1;
  });


