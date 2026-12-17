const mongoose = require("mongoose");

const leaseRequestSchema = new mongoose.Schema({
  land: { type: mongoose.Schema.Types.ObjectId, ref: "Land", required: true },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  message: { type: String, trim: true, maxlength: 1000, default: "" },
  status: { type: String, enum: ["pending", "approved", "declined"], default: "pending" }
}, { timestamps: true });

leaseRequestSchema.index({ land: 1, farmer: 1 }, { unique: true });
module.exports = mongoose.model("LeaseRequest", leaseRequestSchema);
