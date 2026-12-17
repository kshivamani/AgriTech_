const { Router } = require("express");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { authenticate, allowRoles } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = Router();

router.get("/", authenticate, asyncHandler(async (req, res) => {
  const filter = req.user.role === "admin" ? {} :
    req.user.role === "farmer" ? { "items.farmer": req.user.id } : { customer: req.user.id };
  const orders = await Order.find(filter).populate("customer", "name email").sort({ createdAt: -1 });
  return res.json(orders);
}));

router.post("/", authenticate, allowRoles("customer"), asyncHandler(async (req, res) => {
  const { items, deliveryAddress } = req.body;
  if (!Array.isArray(items) || items.length === 0 || !deliveryAddress?.trim()) {
    return res.status(400).json({ message: "Your cart and delivery address are required." });
  }
  const grouped = new Map();
  for (const item of items) {
    const quantity = Number(item.quantity);
    if (!mongoose.isValidObjectId(item.product) || !Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: "One or more cart items are invalid." });
    }
    grouped.set(String(item.product), (grouped.get(String(item.product)) || 0) + quantity);
  }
  const products = await Product.find({ _id: { $in: [...grouped.keys()] } });
  if (products.length !== grouped.size) return res.status(400).json({ message: "A product in your cart is no longer available." });

  const productsById = new Map(products.map((product) => [String(product.id), product]));
  const orderItems = [];
  const reserved = [];
  try {
    for (const [productId, quantity] of grouped) {
      const product = productsById.get(productId);
      const updated = await Product.findOneAndUpdate(
        { _id: productId, quantity: { $gte: quantity } },
        { $inc: { quantity: -quantity } },
        { new: true, runValidators: true }
      );
      if (!updated) {
        const error = new Error(`${product.name} no longer has enough stock for this order.`);
        error.status = 409;
        throw error;
      }
      reserved.push({ product: productId, quantity });
      orderItems.push({
        product: updated.id,
        farmer: updated.farmer,
        name: updated.name,
        quantity,
        unitPrice: updated.price
      });
    }
  const byFarmer = new Map();
  for (const item of orderItems) {
    const farmerId = String(item.farmer);
    if (!byFarmer.has(farmerId)) byFarmer.set(farmerId, []);
    byFarmer.get(farmerId).push(item);
  }
  const orders = await Order.insertMany([...byFarmer.values()].map((farmerItems) => ({
    customer: req.user.id,
    items: farmerItems,
    total: farmerItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
    deliveryAddress
  })));
  return res.status(201).json(orders);
  } catch (error) {
    if (reserved.length > 0) {
      await Product.bulkWrite(reserved.map(({ product, quantity }) => ({
        updateOne: { filter: { _id: product }, update: { $inc: { quantity } } }
      })));
    }
    throw error;
  }
}));

router.patch("/:id/status", authenticate, allowRoles("farmer", "admin"), asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found." });
  const transitions = { pending: ["confirmed"], confirmed: ["ready"], ready: ["delivered"], delivered: [], cancelled: [] };
  if (!transitions[order.status]?.includes(req.body.status)) return res.status(400).json({ message: "That order status change is not allowed." });
  if (req.user.role !== "admin" && !order.items.some((item) => String(item.farmer) === req.user.id)) {
    return res.status(403).json({ message: "You can only update orders containing your products." });
  }
  order.status = req.body.status;
  await order.save();
  return res.json(order);
}));

module.exports = router;
