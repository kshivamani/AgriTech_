const { Router } = require("express");
const Complaint = require("../models/Complaint");
const { authenticate } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = Router();
router.post("/", authenticate, asyncHandler(async (req, res) => {
  const { subject, message } = req.body;
  if (!subject?.trim() || !message?.trim()) return res.status(400).json({ message: "Subject and message are required." });
  return res.status(201).json(await Complaint.create({ submittedBy: req.user.id, subject, message }));
}));
router.get("/mine", authenticate, asyncHandler(async (req, res) => {
  return res.json(await Complaint.find({ submittedBy: req.user.id }).sort({ createdAt: -1 }));
}));
module.exports = router;
