const { Router } = require("express");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Land = require("../models/Land");
const Complaint = require("../models/Complaint");
const LeaseRequest = require("../models/LeaseRequest");
const { authenticate, allowRoles } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = Router();
router.use(authenticate, allowRoles("admin"));

router.get("/summary", asyncHandler(async (_req, res) => {
  const [users, products, orders, landListings, complaints, orderTotals, activity] = await Promise.all([
    User.countDocuments(),
    Product.countDocuments(),
    Order.countDocuments(),
    Land.countDocuments({ available: true }),
    Complaint.countDocuments({ status: { $ne: "resolved" } }),
    Order.aggregate([{ $match: { status: { $ne: "cancelled" } } }, { $group: { _id: null, revenue: { $sum: "$total" }, count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, orders: { $sum: 1 }, sales: { $sum: "$total" } } },
      { $sort: { _id: 1 } }
    ])
  ]);
  return res.json({ users, products, orders, landListings, complaints, revenue: orderTotals[0]?.revenue || 0, activity });
}));

router.get("/users", asyncHandler(async (_req, res) => {
  return res.json(await User.find().select("-password").sort({ createdAt: -1 }).limit(250));
}));

router.patch("/users/:id", asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.active !== undefined) updates.active = Boolean(req.body.active);
  if (req.body.role !== undefined && ["farmer", "customer", "landowner", "admin"].includes(req.body.role)) updates.role = req.body.role;
  if (Object.keys(updates).length === 0) return res.status(400).json({ message: "Provide a valid role or active status." });
  if (String(req.params.id) === req.user.id && updates.active === false) return res.status(400).json({ message: "You cannot deactivate your own account." });
  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).select("-password");
  if (!user) return res.status(404).json({ message: "User not found." });
  return res.json(user);
}));

router.get("/products", asyncHandler(async (_req, res) => res.json(await Product.find().populate("farmer", "name email").sort({ createdAt: -1 }))));
router.delete("/products/:id", asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found." });
  return res.json({ message: "Product removed." });
}));
router.get("/orders", asyncHandler(async (_req, res) => res.json(await Order.find().populate("customer", "name email").sort({ createdAt: -1 }))));
router.get("/land", asyncHandler(async (_req, res) => res.json(await Land.find().populate("owner", "name email").sort({ createdAt: -1 }))));
router.get("/complaints", asyncHandler(async (_req, res) => res.json(await Complaint.find().populate("submittedBy", "name email").sort({ createdAt: -1 }))));
router.patch("/complaints/:id", asyncHandler(async (req, res) => {
  if (!["open", "in_review", "resolved"].includes(req.body.status)) return res.status(400).json({ message: "Choose a valid complaint status." });
  const complaint = await Complaint.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
  if (!complaint) return res.status(404).json({ message: "Complaint not found." });
  return res.json(complaint);
}));
router.get("/lease-requests", asyncHandler(async (_req, res) => res.json(await LeaseRequest.find().populate("land").populate("farmer", "name").populate("owner", "name").sort({ createdAt: -1 }))));

module.exports = router;
