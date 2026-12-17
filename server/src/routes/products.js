const { Router } = require("express");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { authenticate, allowRoles } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = Router();

router.get("/", asyncHandler(async (req, res) => {
  const filter = { quantity: { $gt: 0 } };
  if (req.query.search) filter.$text = { $search: String(req.query.search).slice(0, 100) };
  if (req.query.category && req.query.category !== "All") filter.category = String(req.query.category);
  if (req.query.farmer) filter.farmer = req.query.farmer;
  const products = await Product.find(filter).populate("farmer", "name farmName location").sort({ createdAt: -1 }).limit(100);
  return res.json(products);
}));

router.get("/mine", authenticate, allowRoles("farmer", "admin"), asyncHandler(async (req, res) => {
  const products = await Product.find(req.user.role === "admin" ? {} : { farmer: req.user.id }).sort({ createdAt: -1 });
  return res.json(products);
}));

router.post("/", authenticate, allowRoles("farmer", "admin"), asyncHandler(async (req, res) => {
  const { name, category, price, quantity } = req.body;
  if (!name?.trim() || !category?.trim() || !Number.isFinite(Number(price)) || Number(price) < 0 ||
      !Number.isFinite(Number(quantity)) || Number(quantity) < 0) {
    return res.status(400).json({ message: "Add a product name, category, valid price, and quantity." });
  }
  const product = await Product.create({ ...req.body, farmer: req.user.id });
  return res.status(201).json(product);
}));

router.patch("/:id", authenticate, allowRoles("farmer", "admin"), asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found." });
  if (req.user.role !== "admin" && String(product.farmer) !== req.user.id) return res.status(403).json({ message: "You can only edit your own products." });
  const fields = ["name", "category", "description", "price", "quantity", "unit", "deal", "image"];
  for (const field of fields) if (req.body[field] !== undefined) product[field] = req.body[field];
  await product.save();
  return res.json(product);
}));

router.delete("/:id", authenticate, allowRoles("farmer", "admin"), asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found." });
  if (req.user.role !== "admin" && String(product.farmer) !== req.user.id) return res.status(403).json({ message: "You can only remove your own products." });
  const hasOpenOrder = await Order.exists({ "items.product": product.id, status: { $in: ["pending", "confirmed", "ready"] } });
  if (hasOpenOrder) return res.status(409).json({ message: "This product has active orders and cannot be removed yet." });
  await product.deleteOne();
  return res.json({ message: "Product removed." });
}));

module.exports = router;
