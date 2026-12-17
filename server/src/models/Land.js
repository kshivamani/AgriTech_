const mongoose = require("mongoose");

const landSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  location: { type: String, required: true, trim: true, maxlength: 150 },
  acres: { type: Number, required: true, min: 0.1 },
  pricePerMonth: { type: Number, required: true, min: 0 },
  soil: { type: String, trim: true, maxlength: 80, default: "" },
  waterAvailable: { type: Boolean, default: false },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  available: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model("Land", landSchema);
