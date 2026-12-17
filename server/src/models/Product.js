const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true, trim: true, maxlength: 60 },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
  price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 0 },
  unit: { type: String, trim: true, maxlength: 20, default: "kg" },
  deal: { type: String, trim: true, maxlength: 100, default: "" },
  image: { type: String, trim: true, default: "" },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

productSchema.index({ name: "text", category: "text", description: "text" });
module.exports = mongoose.model("Product", productSchema);
