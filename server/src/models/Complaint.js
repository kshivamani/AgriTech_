const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema({
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  subject: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  status: { type: String, enum: ["open", "in_review", "resolved"], default: "open" }
}, { timestamps: true });

module.exports = mongoose.model("Complaint", complaintSchema);
