const { Router } = require("express");
const Land = require("../models/Land");
const LeaseRequest = require("../models/LeaseRequest");
const { authenticate, allowRoles } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = Router();

router.get("/", asyncHandler(async (_req, res) => {
  const listings = await Land.find({ available: true }).populate("owner", "name location phone").sort({ createdAt: -1 }).limit(100);
  return res.json(listings);
}));

router.get("/mine", authenticate, allowRoles("landowner", "admin"), asyncHandler(async (req, res) => {
  return res.json(await Land.find(req.user.role === "admin" ? {} : { owner: req.user.id }).sort({ createdAt: -1 }));
}));

router.post("/", authenticate, allowRoles("landowner", "admin"), asyncHandler(async (req, res) => {
  const { title, location, acres, pricePerMonth } = req.body;
  if (!title?.trim() || !location?.trim() || Number(acres) <= 0 || Number(pricePerMonth) < 0 ||
      !Number.isFinite(Number(acres)) || !Number.isFinite(Number(pricePerMonth))) {
    return res.status(400).json({ message: "Add a title, location, land size, and monthly price." });
  }
  return res.status(201).json(await Land.create({ ...req.body, owner: req.user.id }));
}));

router.patch("/:id", authenticate, allowRoles("landowner", "admin"), asyncHandler(async (req, res) => {
  const listing = await Land.findById(req.params.id);
  if (!listing) return res.status(404).json({ message: "Land listing not found." });
  if (req.user.role !== "admin" && String(listing.owner) !== req.user.id) return res.status(403).json({ message: "You can only edit your own listings." });
  for (const field of ["title", "location", "acres", "pricePerMonth", "soil", "waterAvailable", "description", "available"]) {
    if (req.body[field] !== undefined) listing[field] = req.body[field];
  }
  await listing.save();
  return res.json(listing);
}));

router.delete("/:id", authenticate, allowRoles("landowner", "admin"), asyncHandler(async (req, res) => {
  const listing = await Land.findById(req.params.id);
  if (!listing) return res.status(404).json({ message: "Land listing not found." });
  if (req.user.role !== "admin" && String(listing.owner) !== req.user.id) return res.status(403).json({ message: "You can only remove your own listings." });
  await listing.deleteOne();
  return res.json({ message: "Land listing removed." });
}));

router.get("/requests", authenticate, asyncHandler(async (req, res) => {
  const filter = req.user.role === "admin" ? {} : req.user.role === "landowner" ? { owner: req.user.id } : { farmer: req.user.id };
  return res.json(await LeaseRequest.find(filter).populate("land").populate("farmer", "name email location").populate("owner", "name email").sort({ createdAt: -1 }));
}));

router.post("/:id/requests", authenticate, allowRoles("farmer"), asyncHandler(async (req, res) => {
  const listing = await Land.findOne({ _id: req.params.id, available: true });
  if (!listing) return res.status(404).json({ message: "This land is no longer available." });
  const request = await LeaseRequest.create({ land: listing.id, farmer: req.user.id, owner: listing.owner, message: req.body.message || "" });
  return res.status(201).json(request);
}));

router.patch("/requests/:id/status", authenticate, allowRoles("landowner", "admin"), asyncHandler(async (req, res) => {
  const request = await LeaseRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Lease request not found." });
  if (req.user.role !== "admin" && String(request.owner) !== req.user.id) return res.status(403).json({ message: "You can only manage requests for your land." });
  if (!["approved", "declined"].includes(req.body.status) || request.status !== "pending") {
    return res.status(400).json({ message: "Choose an available decision for a pending request." });
  }
  request.status = req.body.status;
  await request.save();
  return res.json(request);
}));

module.exports = router;
