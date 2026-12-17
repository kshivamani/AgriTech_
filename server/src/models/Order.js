const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 }
  }],
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["pending", "confirmed", "ready", "delivered", "cancelled"], default: "pending" },
  deliveryAddress: { type: String, required: true, trim: true, maxlength: 300 }
}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);
